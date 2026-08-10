# ARQUITETURA — Etapa 2

---

## 1. Recurso finito com demanda constante > oferta. Como começar a pensar a solução?

Trato isso como um contador com ciclo de vida, não como uma lista de itens que eu distribuo na mão. Antes de decidir a implementação, respondo três coisas: onde mora a contagem de verdade (precisa ser um único lugar, com "reserva se houver" atômico); os recursos são fungíveis ou têm identidade própria (fungível = contador; identificável = preciso rastrear quem ficou com o quê); e o que acontece quando esgota (erro, espera ou fila — pergunta 6).

Ponto de partida: um semáforo contável com uma primitiva atômica única, `try_acquire(cliente, ttl) → token | negado`. Toda a complexidade das próximas perguntas se apoia nela.

Alternativa descartada: linhas "livres" numa tabela com `SELECT` do primeiro disponível. Sem lock explícito, dois `SELECT`s concorrentes pegam a mesma linha — mesma armadilha de atomicidade, só que mais cara de resolver.

---

## 2. Dois clientes pedem o último slot ao mesmo tempo. Como garantir que só um recebe?

É um problema clássico de TOCTOU: se "checar" e "decrementar" são dois passos separados, os dois clientes podem ler `disponivel > 0` antes de qualquer um escrever, e o limite estoura. A solução é fazer as duas coisas numa operação atômica só.

**Minha escolha — Redis com script Lua** (atômico por natureza, já que o Redis processa comandos single-threaded):

```lua
local atual = tonumber(redis.call('GET', KEYS[1]) or '0')
if atual > 0 then
    redis.call('DECR', KEYS[1])
    return 1
end
return 0
```

**Alternativa igualmente válida — UPDATE condicional no Postgres**, contando o rowcount:

```sql
UPDATE pool SET disponivel = disponivel - 1
WHERE id = :pool_id AND disponivel > 0;
-- rowcount = 1 → reservou; 0 → esgotado
```

Descartei a concorrência otimista (CAS com coluna de versão): sob contenção alta, que é o nosso caso, ela gera retries demais. O ponto inegociável é: checagem e decremento precisam ser uma operação só.

---

## 3. O recurso pode ser devolvido pelo cliente OU expirar sozinho. Isso muda a arquitetura?

Muda: deixa de ser um contador puro e vira contador + leases com prazo (token, dono, concedido_em, expira_em).

**Devolução:** precisa ser idempotente e amarrada ao token, senão um retry de rede por timeout pode incrementar o contador duas vezes.

```
release(token):
    se o lease existe e está ativo: remove do conjunto ativo; INCR contador
    senão: no-op
```

**Expiração:** uso TTL nativo (no Redis, cada lease é uma chave com TTL) combinado com um reaper de fundo como rede de segurança — a estratégia lazy sozinha deixa slots "fantasmas" contados como ocupados até alguém esbarrar neles.

**Fencing token** (número monotônico por concessão) é a defesa clássica contra um cliente que perdeu o lease mas ainda "acha" que é dono do recurso — vale citar como mitigação, principalmente se o TTL for justo.

Resumo: o contador sozinho não basta mais; entram lease com prazo, devolução idempotente e expiração (TTL + reaper).

---

## 4. Se o serviço que controla o pool cair no meio da operação, o que acontece com os recursos emprestados?

Depende de onde o estado vive — por isso a decisão nº 1 (fonte única durável) importa. Se o estado fosse só memória do processo, reiniciar seria amnésia total: contador zera enquanto clientes ainda seguram recursos reais. Por isso o estado precisa estar fora do processo (Redis com persistência, ou Postgres): ao reiniciar, o serviço reconstrói sua visão lendo os leases ativos do armazenamento durável.

O TTL da pergunta 3 já resolve boa parte disso de graça: leases de um processo que caiu viram órfãos, e o próprio prazo os devolve ao pool sem intervenção manual.

Uma ressalva: para recurso físico real (conexão viva, lock externo), o registro pode dizer "emprestado" mesmo que o recurso físico tenha morrido junto com o processo — aí preciso de um health check de reconciliação antes de considerá-lo válido de novo.

Garantia de escrita: o lease precisa estar persistido *antes* de confirmar ao cliente, senão dois "donos" podem achar que têm o mesmo recurso após uma queda no meio do caminho.

---

## 5. Segunda instância atrás de um load balancer. Como manter o limite global de 100?

Contador em memória local não sobrevive a isso: com duas instâncias começando em 100 cada, o limite efetivo vira 200, já que uma não sabe o que a outra concedeu.

Solução: externalizar a contagem para um armazenamento central atômico (Redis ou Postgres), com a aplicação stateless em relação a esse dado. Como o check-and-decrement já é atômico (pergunta 2), qualquer número de instâncias competindo contra o mesmo contador respeita o limite naturalmente — quem serializa é o store, não a aplicação.

```
Instância A ─┐
             ├──▶ [ Redis / Postgres ]  ← contador único (limite = 100)
Instância B ─┘
```

Isso cria um ponto único de falha, então o store central precisa de HA (Redis Sentinel/Cluster, ou Postgres com réplica — mas reservas sempre no primário, nunca lendo contagem de réplica assíncrona). Nunca cacheio a contagem localmente: isso reintroduziria o mesmo problema das instâncias divergentes.

Descartei particionar o pool em sub-quotas por instância (simples, mas desperdiça capacidade quando uma instância esgota a cota e outra está ociosa) e lock distribuído tipo Redlock (mais pesado que um decremento atômico simples).

---

## 6. Não há recurso agora, mas um está prestes a ser devolvido. Erro imediato ou espera?

Depende de três fatores principais: o SLA de latência do cliente, a duração típica do lease (empréstimos de milissegundos valem a pena esperar; de minutos, não) e o custo de esperar — uma requisição parada segura um worker/conexão do servidor, então uma fila mal dimensionada só troca escassez de slots por esgotamento de conexões.

Minha decisão: **espera curta e oportunista, com fila FIFO limitada, degradando para fail-fast**. Se a janela provável de liberação é menor que o SLA do cliente, vale uma espera pequena (dezenas a centenas de ms). Se excede o SLA ou a fila está cheia, respondo `429` com `Retry-After`, deixando o retry (com backoff + jitter) por conta do cliente. Fila sempre limitada — infinita só esconde a sobrecarga até ela explodir — e, para esperas mais longas, prefiro `202 Accepted` com polling/webhook a segurar uma conexão síncrona aberta.

Nunca espera ilimitada, nunca fila ilimitada.

---

## Síntese das decisões e trade-offs

| Dimensão | Decisão adotada | Principal alternativa | Trade-off aceito |
|---|---|---|---|
| Modelo | Semáforo contável + leases com prazo | Lista de itens com `SELECT` do livre | Menos flexível p/ recurso identificável, mas mais simples e à prova de corrida |
| Atomicidade | Check-and-decrement atômico (Redis Lua / `UPDATE ... WHERE disponivel>0`) | Concorrência otimista (CAS) | Sob alta contenção evito o excesso de retries do otimista |
| Ciclo de vida | Devolução idempotente por token + TTL + reaper | Só devolução explícita | Custo do reaper em troca de não vazar recursos órfãos |
| Tolerância a falha | Estado externo durável + auto-cura por TTL | Estado em memória | Latência do store externo em troca de sobreviver a quedas |
| Escala horizontal | Contador central atômico (Redis HA), app stateless | Particionar quota por instância | Ponto central a proteger, mas sem desperdício por fragmentação |
| Política de espera | Bounded wait curto + fila FIFO limitada → fail-fast | Fila infinita / espera ilimitada | Rejeita sob pico, mas protege latência e evita esgotar conexões |

Fio condutor: uma primitiva atômica (`try_acquire`/`release`) sobre uma fonte de verdade externa e durável, com leases de prazo finito. Cada pergunta soma uma camada — atomicidade, ciclo de vida, recuperação, estado compartilhado, fila — em cima dessa mesma base.
