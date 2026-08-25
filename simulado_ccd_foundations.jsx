import React, { useState, useEffect, useMemo } from "react";

/*  ────────────────────────────────────────────────────────────────
    SIMULADO — Claude Certified Developer · Foundations
    55 questões de cenário, calibradas pelos pesos oficiais do exame.
    Distribuição:
      Applications & Integration ........ 18  (33.1%)
      Model Selection & Optimization .... 9   (16.8%)
      Agents & Workflows ................ 8   (14.7%)
      Prompt & Context Engineering ...... 6   (11.0%)
      Tools & MCPs ...................... 6   (10.6%)
      Security & Safety ................. 5   (8.1%)
      Claude Code ...................... 2   (3.1%)
      Eval, Testing & Debugging ........ 1   (2.6%)
    ──────────────────────────────────────────────────────────────── */

// ---- Paleta: "blueprint noturno" — azul-ardósia profundo + âmbar sinal ----
const C = {
  bg: "#0E1726", panel: "#F5F3EC", ink: "#141A24",
  slate: "#1C2A3F", slateSoft: "#26374F",
  amber: "#E8A33D", amberSoft: "#FBEFD9",
  sky: "#4C8FB8", skySoft: "#DCEBF2",
  ok: "#2E8B6E", okSoft: "#DDF0E9",
  no: "#C0503F", noSoft: "#F8E4E0",
  muted: "#7C8AA0",
};

const Q = [
  // ══════════════════════════ APPLICATIONS & INTEGRATION (18) ══════════════════════════
  {
    d: "Applications & Integration", pick: 1,
    q: "Um app financeiro roda tudo dentro da conta AWS do cliente por exigência de governança, e o cliente audita para garantir que nenhum dado saia daquele boundary. A equipe quer o modelo mais novo, que saiu primeiro na API first-party. O que deve guiar a escolha de plataforma?",
    o: [
      "Amazon Bedrock, para o Claude rodar dentro do boundary de governança e dados já existente na AWS do cliente",
      "A API first-party, porque recebe modelos novos primeiro; basta adicionar controles de rede por cima para satisfazer o auditor",
      "Self-hosting local, já que é a única forma verdadeiramente auditável de garantir residência de dados",
      "A plataforma que tiver o modelo de maior tier disponível no momento da decisão",
    ],
    c: [0],
    w: "Quando residência de dados e governança são a restrição dominante, escolha a plataforma que mantém tudo no cloud e no boundary de compliance do cliente — aqui, Bedrock. Recência de modelo, controles de rede 'por cima', e a suposição de que só self-hosting é auditável todos ignoram a restrição real.",
  },
  {
    d: "Applications & Integration", pick: 1,
    q: "Uma ferramenta de suporte reutiliza UMA única conversa longa do Claude para TODOS os clientes 'para preservar contexto'. Qual o defeito de design?",
    o: [
      "Dados de um cliente vazam para as respostas de outro; cada usuário/caso precisa da própria conversa com apenas o próprio contexto",
      "Nenhum, desde que a context window seja grande o bastante para caber o histórico de todos os clientes",
      "É só um problema de latência, já que conversas longas respondem mais devagar",
      "Quebra o prompt caching e nada além disso",
    ],
    c: [0],
    w: "Higiene de sessão: compartilhar uma conversa entre clientes faz o dado de um sangrar nas respostas de outro — falha de privacidade e de correção. Uma window grande não corrige o vazamento, e latência ou caching não são o problema central.",
  },
  {
    d: "Applications & Integration", pick: 1,
    q: "Um assistente RAG responde com confiança, mas os usuários não conseguem saber qual documento recuperado sustenta cada afirmação. Melhor melhoria?",
    o: [
      "Instruir o modelo a fundamentar cada afirmação nas passagens fornecidas e citar qual passagem a sustenta, e validar que as passagens citadas realmente existem",
      "Aumentar a recuperação de 5 para 50 passagens, para sempre haver material de suporte em algum lugar do contexto",
      "Baixar a temperature para as respostas soarem menos confiantes",
      "Mover as passagens para o system prompt",
    ],
    c: [0],
    w: "Respostas fundamentadas e citáveis vêm de instruir a citação contra as passagens fornecidas e validar as citações. 50 passagens adicionam ruído e custo, temperature não cria atribuição, e realocar não muda nada sobre citar.",
  },
  {
    d: "Applications & Integration", pick: 2,
    q: "Você monta uma resposta em streaming que inclui uma tool call. Quais DUAS afirmações estão corretas? (Escolha 2)",
    o: [
      "Os argumentos JSON de uma tool call chegam incrementalmente ao longo de eventos delta e devem ser acumulados antes de parsear",
      "O fim do stream HTTP não é, por si só, confirmação de mensagem completa; a conclusão é sinalizada pelo evento stop",
      "Cada evento delta é um objeto JSON de argumentos completo e parseável de forma independente",
      "Tool calls nunca são incluídas em respostas em streaming",
    ],
    c: [0, 1],
    w: "Streaming entrega argumentos de tool em deltas parciais que você acumula, e a conclusão é sinalizada pelo evento stop, não pelo socket fechando. Deltas são fragmentos, não JSON autônomo, e tool calls absolutamente aparecem em streaming.",
  },
  {
    d: "Applications & Integration", pick: 1,
    q: "Um recurso precisa flagar mensagens de chat ao vivo em menos de um segundo e, separadamente, re-pontuar todo o arquivo de mensagens uma vez por mês para um relatório de compliance. Como dividir essas duas necessidades?",
    o: [
      "Chamadas síncronas para a moderação ao vivo; Batches API para a re-pontuação mensal do arquivo",
      "Batches API para ambos, já que consolidar tudo num só caminho de API simplifica a base de código",
      "Síncronas para ambos, aceitando o custo maior na re-pontuação mensal para evitar manter dois caminhos",
      "Streaming para a re-pontuação mensal, já que streaming é a opção mais barata independente da urgência",
    ],
    c: [0],
    w: "Cada carga combina com seu próprio SLA: moderação ao vivo precisa de resposta em tempo real, e o job mensal tolerante pertence ao Batches por custo. Consolidar de qualquer lado sacrifica latência ou custo sem benefício, e streaming não reduz custo por token.",
  },
  {
    d: "Applications & Integration", pick: 2,
    q: "Quais DOIS cenários genuinamente justificam a Batches API em vez de chamadas síncronas? (Escolha 2)",
    o: [
      "Re-indexar uma biblioteca de documentos durante a madrugada, sem ninguém esperando o resultado",
      "Pontuar um backlog de 200.000 tickets de suporte para um dashboard semanal",
      "Responder à pergunta de um cliente num widget de chat ao vivo",
      "Validar um campo de formulário enquanto o usuário digita",
    ],
    c: [0, 1],
    w: "Ambos são jobs grandes e tolerantes a latência, sem ninguém aguardando resposta imediata — o ponto ideal do batch. Chat ao vivo e validação em tempo de digitação precisam de resposta síncrona imediata.",
  },
  {
    d: "Applications & Integration", pick: 1,
    q: "Um app de inspeção envia quatro fotos do mesmo local e pede ao Claude para compará-las. Como isso deve ser estruturado?",
    o: [
      "As quatro como blocos de imagem numa única mensagem, junto com a instrução em texto, para o modelo vê-las juntas",
      "Quatro conversas separadas, uma por imagem, e uma quinta chamada para mesclar as respostas, já que uma mensagem só comporta uma imagem",
      "Como URLs coladas no texto do prompt",
      "Apenas como um PDF, já que múltiplas imagens cruas não são suportadas",
    ],
    c: [0],
    w: "Uma única mensagem pode carregar múltiplos blocos de imagem com texto, deixando o modelo compará-las diretamente. Dividir em chamadas por imagem perde a comparação, URLs coladas não são input de imagem, e múltiplas imagens cruas são plenamente suportadas.",
  },
  {
    d: "Applications & Integration", pick: 1,
    q: "Seu serviço Python usa o SDK da Anthropic. Um colega afirma que usar o SDK significa que você não está mais chamando a API REST. O que é correto?",
    o: [
      "O SDK encapsula a mesma API REST, adicionando helpers tipados, retries e tratamento de auth; as chamadas HTTP subjacentes são idênticas",
      "O SDK fala um protocolo binário proprietário que ignora HTTP por completo, e é por isso que é mais rápido que REST cru",
      "O SDK roda o modelo localmente",
      "O SDK é obrigatório; chamadas REST cruas não são suportadas",
    ],
    c: [0],
    w: "SDKs cliente encapsulam a API REST com ergonomia como tipagem, retries e auth; as chamadas na rede são o mesmo HTTP. Não há bypass proprietário, nada roda localmente, e REST cru continua plenamente suportado.",
  },
  {
    d: "Applications & Integration", pick: 1,
    q: "Você invoca o Claude por um endpoint hospedado de um vendor terceiro em vez da API first-party. Qual afirmação é precisa?",
    o: [
      "O formato de request e response da Messages API se mantém consistente, mas autenticação, headers disponíveis e alguns padrões de acesso podem diferir por vendor",
      "Vendors terceiros rodam um modelo completamente diferente que apenas compartilha o mesmo nome",
      "Streaming só está disponível pela API first-party",
      "Tool use fica indisponível quando invocado por um vendor terceiro",
    ],
    c: [0],
    w: "Acesso via vendor geralmente preserva o formato da Messages API enquanto difere em auth e alguns detalhes de plataforma. É a mesma família de modelo, e streaming e tool use não são exclusivos da first-party.",
  },
  {
    d: "Applications & Integration", pick: 1,
    q: "Seu app fixa claude-model-2026-06-15 em produção. Uma nova versão datada sai com uma mudança quebradora documentada em como escapa caracteres especiais na saída de código. Seu pipeline parseia essa saída com regex ajustada ao escaping antigo. Qual é o caminho de migração seguro?",
    o: [
      "Testar a nova versão contra seu parser e sua eval suite em staging, atualizar a regex se necessário, e então promover deliberadamente",
      "Atualizar em produção imediatamente, já que raciocínio melhor sempre compensa uma pequena diferença de formatação",
      "Ignorar a nova versão permanentemente para nunca mais mexer no parser",
      "Desligar o parser e passar a saída crua direto para os usuários",
    ],
    c: [0],
    w: "Uma mudança quebradora documentada na formatação exige validar e ajustar o código dependente antes de promover. Atualizar às cegas quebra o parser em silêncio, congelar para sempre perde ganhos reais, e desligar o parser abandona a validação.",
  },
  {
    d: "Applications & Integration", pick: 1,
    q: "Seu schema de extração estruturada tem 40 campos opcionais, e o modelo frequentemente preenche valores plausíveis mas incorretos para campos que não estavam de fato no documento de origem. Que problema de design isso aponta?",
    o: [
      "O schema provavelmente precisa de uma forma de representar 'campo não encontrado' explicitamente, em vez de forçar um valor em todo campo esteja ou não sustentado pela entrada",
      "O tier do modelo é pequeno demais e deve simplesmente ser elevado",
      "O formato do documento de entrada não é suportado",
      "O schema tem poucos campos e deve ser expandido ainda mais",
    ],
    c: [0],
    w: "Forçar um valor em todo campo incentiva fabricação quando a origem não tem aquele dado; um null ou 'not-found' explícito deixa o modelo reportar ausência honestamente. Tier não é o motivo de uma lacuna de schema, o formato não está implicado, e mais campos agravam em vez de corrigir.",
  },
  {
    d: "Applications & Integration", pick: 1,
    q: "Um único system prompt grande é seguido de um bloco de perfil por usuário que muda diariamente, depois a pergunta do usuário. Você quer cachear o máximo possível sem cachear dado de perfil obsoleto. Qual a jogada certa?",
    o: [
      "Colocar um cache breakpoint após o system prompt estável e outro separado após o bloco de perfil, para cada segmento estável ser cacheado de forma independente",
      "Cachear o prompt inteiro montado como um bloco só, aceitando que a seção de perfil força um cache miss total toda vez que muda",
      "Desabilitar o cache de vez, já que qualquer conteúdo dinâmico em qualquer lugar do prompt invalida o mecanismo inteiro",
      "Mover o bloco de perfil para depois da pergunta do usuário, para não importar mais onde ele fica",
    ],
    c: [0],
    w: "Múltiplos cache breakpoints deixam você cachear cada segmento estável de forma independente, então a mudança diária de perfil só invalida o próprio segmento, não o prefixo inteiro. Cachear como um bloco só ou desabilitar de vez joga fora o ganho do system prompt estável, e mover o perfil para depois da pergunta não corrige a segmentação.",
  },
  {
    d: "Applications & Integration", pick: 1,
    q: "Múltiplos recursos do seu app cada um mantém sua própria conversa separada com o Claude para o mesmo usuário final, sem nenhuma consciência das outras. Um usuário reclama que o assistente 'esquece' coisas entre recursos. Qual é a resposta de arquitetura de fato?",
    o: [
      "Pode ser um tradeoff de design intencional: alguns recursos genuinamente merecem conversas isoladas, e memória entre recursos é um recurso distinto a projetar deliberadamente se desejado, não um default automático",
      "Todo recurso deve sempre compartilhar uma única conversa gigante para nada nunca ser esquecido",
      "A context window é pequena demais e precisa ser aumentada antes de qualquer outra coisa",
      "É sempre um bug, a ser corrigido mesclando todas as conversas",
    ],
    c: [0],
    w: "Fronteiras de sessão são uma escolha de design: conversas isoladas por recurso frequentemente são corretas por escopo e privacidade, e memória compartilhada, se desejada, precisa ser construída deliberadamente. Forçar uma conversa única ignora necessidades legítimas de isolamento, tamanho de window não é o motor aqui, e chamar de bug automático pula o tradeoff real.",
  },
  {
    d: "Applications & Integration", pick: 1,
    q: "Um cliente exige que todos os dados fiquem dentro da organização Google Cloud existente dele. Como isso deve moldar a escolha de plataforma?",
    o: [
      "Rodar o Claude via Google Vertex AI, para ficar dentro do cloud e do boundary de governança do cliente",
      "Usar a API first-party e recriar os controles de governança do cliente em volta dela, já que ficar na plataforma nativa vale a migração onde quer que o dado esteja hoje",
      "Insistir em self-hosting como o único caminho compliant",
      "Escolher a plataforma que lançou o modelo mais novo",
    ],
    c: [0],
    w: "Quando a residência de dados aponta para um cloud existente, rode o Claude pela plataforma daquele cloud — aqui, Vertex AI. Recriar controles em outro lugar, supor que só self-hosting é compliant, ou perseguir recência de modelo ignoram a restrição.",
  },
  {
    d: "Applications & Integration", pick: 2,
    q: "Preparando um build para reuso e deploy seguro, quais DUAS práticas importam mais? (Escolha 2)",
    o: [
      "Fixar (pin) a versão do modelo em produção",
      "Versionar seus prompts para que uma mudança possa ser atribuída e revertida",
      "Sempre fazer deploy no modelo mais novo automaticamente para se manter atual",
      "Manter prompts inline e não versionados para reduzir overhead",
    ],
    c: [0, 1],
    w: "Fixar o modelo e versionar prompts tornam mudanças deliberadas, atribuíveis e reversíveis. Auto-atualizar e prompts inline não versionados removem exatamente o controle do qual reuso e rollback dependem.",
  },
  {
    d: "Applications & Integration", pick: 1,
    q: "Você precisa de uma feature que coordene três deployments separados do Claude num único workflow (um classificador, um extrator e um sintetizador), e a auditoria de segurança precisa aprovar onde os dados trafegam entre eles. Qual é a primeira coisa a definir?",
    o: [
      "Onde ficam os boundaries de dados e identidade entre os três deployments, para o workflow inteiro passar por uma revisão de segurança",
      "Qual dos três usa o maior tier de modelo, já que esse determina a qualidade geral do pipeline",
      "Se todos os três podem compartilhar a mesma conversa para reduzir custo",
      "Qual framework de orquestração tem a comunidade maior no GitHub",
    ],
    c: [0],
    w: "Coordenar múltiplos deployments sob revisão de segurança começa por mapear os boundaries de dados e identidade entre eles. Tier de modelo, conversa compartilhada e popularidade de framework não são a primeira decisão quando o gargalo é a aprovação de segurança.",
  },
  {
    d: "Applications & Integration", pick: 1,
    q: "Uma equipe de procurement precisa comparar rodar o Claude na API first-party, no Bedrock e no Vertex, e assinar embaixo da decisão. Além de custo, quais eixos essa comparação precisa cobrir para a decisão ser defensável?",
    o: [
      "Latência e compliance, além de custo, para segurança e procurement poderem aprovar em vez de aceitar um default do time",
      "Apenas qual plataforma tem o logo mais reconhecido no mercado",
      "Apenas a data de lançamento do modelo mais recente em cada plataforma",
      "Apenas a linguagem do SDK preferida pela equipe de engenharia",
    ],
    c: [0],
    w: "Uma escolha de plataforma que procurement e segurança assinam se compara em latência, compliance e custo — não num default do time. Reconhecimento de marca, recência de modelo isolada e preferência de SDK não sustentam uma decisão sob revisão.",
  },
  {
    d: "Applications & Integration", pick: 1,
    q: "Empacotando uma solução que funcionou como um accelerator reutilizável para o próximo engagement configurar em vez de reconstruir. Qual forma melhor serve a esse objetivo?",
    o: [
      "Um template de agente parametrizado, um MCP server configurável ou uma eval suite portátil — um asset configurável, não código a ser reescrito",
      "Um script único hardcoded com os valores do primeiro cliente embutidos ao longo do código",
      "Um documento de texto descrevendo em prosa como a solução foi construída, sem artefatos executáveis",
      "Uma cópia integral do repositório do primeiro cliente, incluindo os dados dele, entregue como ponto de partida",
    ],
    c: [0],
    w: "Um accelerator reutilizável é um asset parametrizado/configurável — template de agente, MCP server ou eval suite portátil — que o próximo engagement ajusta. Scripts hardcoded, prosa sem artefatos e cópias com dados do cliente anterior não são reutilizáveis nem seguros.",
  },

  // ══════════════════════════ MODEL SELECTION & OPTIMIZATION (9) ══════════════════════════
  {
    d: "Model Selection & Optimization", pick: 1,
    q: "O comportamento de um assistente em produção mudou da noite para o dia sem nenhum deploy. A config referencia o modelo por um alias flutuante em vez de uma string de versão datada. O que aconteceu, e qual é a correção?",
    o: [
      "O alias avançou para um release de modelo mais novo; fixe uma versão datada e promova upgrades deliberadamente após evals",
      "A API retreinou o modelo silenciosamente no seu tráfego; faça opt-out de treino no console",
      "Um cache serviu completions obsoletas; limpe o prompt cache",
      "A temperature derivou para cima com o tempo; reset para o valor configurado",
    ],
    c: [0],
    w: "Aliases flutuantes seguem novos releases, então o comportamento pode mudar sem deploy do seu lado. Fixar uma versão datada torna upgrades deliberados. A API não retreina no seu endpoint, caches retornam seu próprio prefixo e não respostas obsoletas, e temperature não deriva.",
  },
  {
    d: "Model Selection & Optimization", pick: 1,
    q: "Finance pede o gasto de Claude por feature, mas você não tem número nenhum hoje. Qual é o primeiro passo prático?",
    o: [
      "Ler o campo usage retornado em cada resposta da API e registrar tokens de input/output por feature",
      "Estimar por contagem de caracteres, já que tokens são ~4 caracteres cada e a aproximação basta para contabilidade",
      "Dividir a fatura mensal igualmente entre as features",
      "Habilitar extended thinking para obter um faturamento mais detalhado",
    ],
    c: [0],
    w: "Toda resposta reporta seu uso de tokens; logar isso por feature dá números reais. Estimativa por caractere deriva por tipo de conteúdo, divisão igual esconde os drivers reais, e thinking nada tem a ver com detalhe de faturamento.",
  },
  {
    d: "Model Selection & Optimization", pick: 1,
    q: "Você habilitou prompt caching mas a taxa de acerto está perto de zero. O prompt é montado assim: [data de hoje] + [perfil do usuário] + [manual de políticas de 20k tokens] + [pergunta]. Por quê?",
    o: [
      "A data e o perfil dinâmicos ficam antes do manual, então o prefixo nunca é idêntico entre chamadas; mova o conteúdo estável para o começo e o dinâmico depois",
      "Caching precisa da Batches API e não funciona em chamadas síncronas",
      "20k tokens excedem o tamanho máximo de prefixo cacheável",
      "Caching só se aplica a tokens de output, então a montagem do input é irrelevante",
    ],
    c: [0],
    w: "Um cache casa com um prefixo idêntico; conteúdo dinâmico na frente quebra o match toda chamada. Ponha o manual estável primeiro e os valores dinâmicos depois. Caching funciona em chamadas síncronas, 20k está bem dentro do cacheável, e caching é um mecanismo do lado do input.",
  },
  {
    d: "Model Selection & Optimization", pick: 1,
    q: "Um endpoint serve tanto lookups triviais quanto planejamento ocasional multi-restrição bem difícil. Você quer UMA config que gaste raciocínio só onde vale. Qual opção?",
    o: [
      "Adaptive thinking, deixando o esforço escalar com a tarefa",
      "Extended thinking travado no esforço máximo, para os casos difíceis estarem sempre cobertos e os fáceis só terminarem um pouco mais devagar",
      "Fast mode em todas as chamadas",
      "Dois deployments separados com um humano roteando entre eles",
    ],
    c: [0],
    w: "Adaptive thinking escala o esforço por tarefa, exatamente o encaixe para carga mista. Máximo em tudo paga custo de thinking nos lookups triviais, fast mode subatende os casos difíceis, e roteamento humano não escala.",
  },
  {
    d: "Model Selection & Optimization", pick: 1,
    q: "Um sumarizador de documento jurídico precisa captar nuance contratual sutil, e um bot de busca no wiki interno só precisa achar a página certa rápido. Como os tiers devem diferir?",
    o: [
      "Um tier de maior capacidade para a tarefa jurídica com nuance e um tier mais rápido e barato para a tarefa de retrieval mais simples",
      "O mesmo tier para ambos, já que consistência entre features importa mais que casar capacidade com dificuldade",
      "O tier mais barato para ambos, para controlar custo de forma uniforme",
      "O tier mais alto para ambos, para evitar qualquer risco de perder algo",
    ],
    c: [0],
    w: "Casar tier com dificuldade é o tradeoff central: trabalho denso em nuance justifica um tier maior, e retrieval simples não precisa. Tier uniforme em qualquer direção ou paga demais ou subatende uma das tarefas.",
  },
  {
    d: "Model Selection & Optimization", pick: 1,
    q: "Você quer prever o gasto do próximo trimestre para uma feature crescendo 15% ao mês. Quais insumos um modelo de custo sólido precisa?",
    o: [
      "Uso histórico de tokens por request, a taxa de crescimento e o preço por token atual, projetados para frente",
      "Só o total da fatura do mês atual, extrapolado por chute",
      "O número de engenheiros no time",
      "O tamanho da context window, independente de quanto dela é de fato usado por chamada",
    ],
    c: [0],
    w: "Um modelo de custo precisa de dados reais de uso, uma premissa de crescimento e preço, projetados para frente sistematicamente. Tamanho do time é irrelevante ao gasto, uma fatura extrapolada por chute não tem base de crescimento, e o tamanho da window nada diz sobre tokens de fato consumidos.",
  },
  {
    d: "Model Selection & Optimization", pick: 1,
    q: "Sob carga de pico, algumas chamadas retornam erro 429 (rate-limit) e outras 529 (overloaded). Comportamento correto do cliente?",
    o: [
      "Retry com exponential backoff e jitter, respeitando qualquer orientação de retry-after, e descartar ou enfileirar trabalho não urgente",
      "Retry dos 429 num loop apertado já que o limite reseta rápido, e tratar os 529 como falhas permanentes para mostrar ao usuário de imediato",
      "Fazer failover imediato de toda chamada para um tier de modelo diferente",
      "Aumentar max_tokens para cada chamada fazer mais e você precisar de menos delas",
    ],
    c: [0],
    w: "Ambos são transitórios: recue com jitter e enfileire o que pode esperar. Loop apertado piora o pico, 529 não é permanente, failover geral muda comportamento sem resolver carga, e max_tokens não reduz a taxa de requests de forma significativa.",
  },
  {
    d: "Model Selection & Optimization", pick: 1,
    q: "Numa sessão longa de agente, o mesmo prefixo de instruções (10k tokens) é reenviado a cada turno. O que reduz o custo repetido de input?",
    o: [
      "Cache checkpoints sobre o prefixo estável, para o trecho não alterado ser reutilizado a custo reduzido",
      "Baixar max_tokens a cada turno para as respostas encurtarem e o custo de input por turno cair ao longo da sessão",
      "Mudar a sessão para batch mode",
      "Adicionar mais few-shot examples ao prefixo",
    ],
    c: [0],
    w: "Cache checkpoints reutilizam o prefixo não alterado a custo reduzido. max_tokens limita output e não input, batch não serve a uma sessão ao vivo, e mais examples adicionam tokens.",
  },
  {
    d: "Model Selection & Optimization", pick: 1,
    q: "Uma carga é simples e sensível a latência e não precisa de raciocínio passo a passo. Qual config encaixa?",
    o: [
      "Pular extended thinking, habilitando-o só onde uma passada de raciocínio muda a resposta",
      "Ligar extended thinking de esforço máximo para até as respostas simples serem extra confiáveis e você nunca se arrepender",
      "Sempre rotear para o maior modelo",
      "Travar adaptive thinking no maior esforço permanentemente",
    ],
    c: [0],
    w: "Esforço de raciocínio deve ser gasto só onde muda a resposta. Maximizar thinking ou tier num trabalho simples e sensível a latência só adiciona custo e latência.",
  },

  // ══════════════════════════ AGENTS & WORKFLOWS (8) ══════════════════════════
  {
    d: "Agents & Workflows", pick: 1,
    q: "Um workflow hardcoded de cinco passos trata invoices, mas invoices de um novo fornecedor chegam em formatos imprevisíveis e o workflow quebra neles. O que isso sinaliza em termos de arquitetura?",
    o: [
      "As entradas agora caem fora do caminho codificável, então a parte variável justifica um agente que decide passos em runtime",
      "O workflow precisa de mais passos: enumere cada formato de fornecedor como seu próprio branch e adicione um branch sempre que um novo surgir",
      "O tier do modelo é pequeno demais",
      "O workflow deve ser substituído por um único prompt grande",
    ],
    c: [0],
    w: "Workflows servem a caminhos que você consegue escrever; quando as entradas saem do caminho, a parte variável é território de agente. Enumerar cada formato é uma corrida perdida, tier não é a questão, e um mega-prompt também não é.",
  },
  {
    d: "Agents & Workflows", pick: 1,
    q: "Numa hierarquia manager/supervisor, qual é o trabalho do manager?",
    o: [
      "Decompor o objetivo, delegar subtarefas a subagentes especializados e integrar os resultados deles",
      "Executar ele mesmo cada subtarefa enquanto os subagentes observam e dão feedback sobre o trabalho dele a cada passo",
      "Aplicar os rate limits da API entre o time de agentes",
      "Cachear os prompts dos subagentes",
    ],
    c: [0],
    w: "O manager decompõe, delega a especialistas e integra. Ele não faz todo o trabalho com subagentes como revisores, e rate limiting ou caching são preocupações de infraestrutura, não o papel da hierarquia.",
  },
  {
    d: "Agents & Workflows", pick: 1,
    q: "Sua equipe está montando à mão passagem de estado, retries e branching entre oito passos de agente, e virou espaguete. Para que servem frameworks como LangGraph, Strands ou PydanticAI?",
    o: [
      "Fornecem a camada de orquestração: controle de fluxo em grafo ou tipado, estado explícito e retries, para você parar de montar o encanamento à mão",
      "Fazem fine-tune do modelo para ele internalizar os oito passos e nenhum código de orquestração ser mais necessário",
      "Substituem a necessidade de schemas de tool",
      "São bancos de dados vetoriais para retrieval",
    ],
    c: [0],
    w: "Frameworks de abstração agêntica estruturam controle de fluxo multi-passo, estado e recuperação. Não fazem fine-tune de modelos, tools ainda precisam de schemas, e não são vector stores.",
  },
  {
    d: "Agents & Workflows", pick: 1,
    q: "Durante uma sessão de Claude Code, um desvio (auditar uma árvore de dependências) ameaça inundar a conversa principal com saída. Qual é a jogada idiomática?",
    o: [
      "Entregar a auditoria a um subagente, que trabalha no próprio contexto e retorna só as descobertas à thread principal",
      "Rodar a auditoria na thread principal mas pedir saída enxuta, mantendo tudo num lugar só para nada se perder entre contextos",
      "Abortar a auditoria e fazê-la manualmente depois",
      "Abrir um segundo terminal e colar os resultados de um para o outro",
    ],
    c: [0],
    w: "Subagentes isolam trabalho lateral ruidoso no próprio contexto e retornam um resultado compacto, mantendo a thread principal limpa. Enxuto-mas-inline ainda gasta a window principal, e abortar ou colar à mão joga fora a ferramenta.",
  },
  {
    d: "Agents & Workflows", pick: 1,
    q: "Uma tarefa tem passos em sua maioria fixos, mas um passo ocasionalmente precisa que o agente escolha entre duas abordagens válidas com base em dados nunca vistos antes. Como arquitetar?",
    o: [
      "Um workflow no geral, com um pequeno ponto de decisão agêntico limitado apenas no passo variável",
      "Um agente totalmente autônomo para cada passo, já que qualquer variabilidade em qualquer lugar significa que a tarefa toda deve ser agêntica",
      "Um workflow rígido sem passo agêntico, exigindo que um humano escolha a abordagem toda vez manualmente",
      "Dois workflows hardcoded totalmente separados, um por abordagem possível, escolhidos ao acaso",
    ],
    c: [0],
    w: "Passos majoritariamente fixos com um ponto de julgamento genuíno pedem um workflow com uma decisão agêntica pequena e limitada, não uma virada total para autonomia. Autonomia plena sobrecorrige por um ponto variável, um workflow totalmente rígido não consegue decidir, e escolha aleatória ignora os dados que deveriam informar a decisão.",
  },
  {
    d: "Agents & Workflows", pick: 1,
    q: "Um workflow atualmente ramifica em onze tipos de documento com um caminho de código dedicado para cada, e um décimo-segundo tipo apareceu sem caminho existente. O instinto do time é adicionar um décimo-segundo branch. O que considerar em vez disso?",
    o: [
      "Se o próprio fator de ramificação já sinaliza que isto virou território de agente, já que novos tipos de documento surgem mais rápido do que branches conseguem ser escritos",
      "Escrever o décimo-segundo branch imediatamente, já que workflows devem sempre ser estendidos para cobrir todo caso novo conforme aparece",
      "Deletar os onze branches existentes e recomeçar sem substituto claro",
      "Ignorar o décimo-segundo tipo de documento por completo até um branch ser conveniente de escrever",
    ],
    c: [0],
    w: "Um workflow cuja contagem de branches cresce mais rápido do que você consegue manter é o sinal para reconsiderar a arquitetura, não só somar o branch doze. Somar branches sem fim é a corrida perdida que motivou a reconsideração, deletar tudo sem plano é imprudente, e ignorar entradas novas perde trabalho real.",
  },
  {
    d: "Agents & Workflows", pick: 1,
    q: "Um agente de pesquisa precisa ler 40 documentos e produzir uma síntese única com citações, mas tudo num contexto só degrada a qualidade. Melhor abordagem?",
    o: [
      "Ter subagentes extraindo de cada documento em isolamento, depois sintetizar a partir dos extratos compactos",
      "Carregar os 40 de uma vez e subir max_tokens o mais alto que o modelo permitir para nada ficar de fora do contexto único",
      "Usar apenas os documentos que couberem confortavelmente",
      "Baixar a temperature",
    ],
    c: [0],
    w: "Isolar cada documento num subagente mantém os contextos limpos e alimenta a síntese com extratos compactos. Empilhar os 40 é o inchaço que degradou a qualidade, descartar documentos perde dados, e temperature é irrelevante.",
  },
  {
    d: "Agents & Workflows", pick: 1,
    q: "Você consegue escrever a sequência fixa e exata de passos que uma tarefa sempre segue. Qual arquitetura é correta, e por quê?",
    o: [
      "Um workflow, porque o caminho é conhecido e codificá-lo evita o custo e a não-determinismo de um agente",
      "Um agente, porque agentes são mais capazes e à prova de futuro e você sempre pode restringir depois se a latência e o custo extras incomodarem em produção",
      "Um único mega-prompt contendo todos os passos",
      "Chamadas independentes e sem ordem",
    ],
    c: [0],
    w: "Um caminho fixo e conhecido é um workflow: determinístico e mais barato. Recorrer a um agente adiciona não-determinismo e custo que você não precisa, e um mega-prompt ou chamadas sem ordem não conseguem sequenciar o trabalho de forma confiável.",
  },

  // ══════════════════════════ PROMPT & CONTEXT ENGINEERING (6) ══════════════════════════
  {
    d: "Prompt & Context Engineering", pick: 1,
    q: "Texto livre do usuário flui para um prompt que também contém suas instruções. Além de delimitar, qual é o passo de sanitização de input?",
    o: [
      "Remover ou neutralizar conteúdo tipo-controle no texto do usuário, como markup que imita seus delimitadores ou rótulos de papel, antes de ele entrar no prompt",
      "Corrigir ortografia e gramática do texto do usuário para o modelo ler com mais precisão e interpretar menos errado",
      "Converter o texto para maiúsculas para as instruções se destacarem",
      "Fazer hash do texto do usuário e incluir só o hash",
    ],
    c: [0],
    w: "Sanitização neutraliza conteúdo que poderia se passar pela estrutura do seu prompt, como delimitadores ou rótulos de papel falsos. Corretor é cosmético, maiúsculas nada muda quanto a injection, e hash destrói o conteúdo que o modelo precisa.",
  },
  {
    d: "Prompt & Context Engineering", pick: 1,
    q: "Seu pipeline RAG faz embedding de documentos inteiros de 30 páginas como chunks únicos. O retrieval 'funciona' mas as respostas são vagas e o contexto enche instantaneamente. Qual a correção?",
    o: [
      "Fatiar os documentos em passagens menores e semanticamente coerentes, para o retrieval retornar trechos focados e relevantes em vez de documentos inteiros",
      "Manter chunks de documento inteiro mas subir a contagem de retrieval para o modelo ter ainda mais documentos completos por pergunta",
      "Trocar o modelo de embedding por um maior",
      "Pedir ao modelo para ignorar as partes irrelevantes",
    ],
    c: [0],
    w: "Chunks de documento inteiro cegam a precisão do retrieval e estouram o orçamento; passagens menores e coerentes retornam exatamente o material relevante. Mais documentos inteiros piora ambos, um embedder maior não corrige granularidade, e 'ignore o resto' ainda paga pelo resto.",
  },
  {
    d: "Prompt & Context Engineering", pick: 1,
    q: "Uma sessão de agente que dura o dia inteiro precisa continuar, mas o histórico cresceu perto do limite da window e as saídas antigas de tool estão quase todas obsoletas. Qual alavanca encaixa?",
    o: [
      "Compactar o histórico: resumir ou podar turnos e saídas de tool obsoletos preservando decisões e estado em aberto",
      "Começar deletando o system prompt e as definições de tool primeiro, já que são os maiores blocos únicos da window",
      "Subir max_tokens",
      "Aumentar a temperature para as respostas ficarem mais curtas",
    ],
    c: [0],
    w: "Compactação resume ou poda histórico obsoleto mantendo o que ainda importa. O system prompt e as definições de tool são estruturais, max_tokens governa output e não histórico, e temperature não gerencia a window.",
  },
  {
    d: "Prompt & Context Engineering", pick: 1,
    q: "Um prompt enterra a instrução mais importante no meio de seis parágrafos de contexto de fundo. O modelo insiste em não cumpri-la. Qual a correção mais direta?",
    o: [
      "Mover a instrução crítica para o começo ou o fim do prompt, onde os modelos atendem de forma mais confiável, e enxugar o contexto desnecessário",
      "Repetir os seis parágrafos de fundo duas vezes para a instrução ganhar mais exposição total",
      "Trocar para uma temperature menor para o modelo ler com mais cuidado",
      "Adicionar a instrução como uma sexta ocorrência no meio para ela aparecer mais vezes",
    ],
    c: [0],
    w: "Entradas longas são lidas de forma menos confiável no meio, então instruções críticas ficam no começo ou no fim, com o fundo desnecessário enxugado. Dobrar o fundo ou repetir no meio não corrige o problema de posição, e temperature não afeta a atenção posicional.",
  },
  {
    d: "Prompt & Context Engineering", pick: 1,
    q: "Ao longo de uma conversa longa, o formato de saída do modelo lentamente deriva do que você pediu. Qual técnica trata esse tipo de falha?",
    o: [
      "Completar e apertar o system prompt para a regra de formato ficar declarada de forma durável",
      "Adicionar três few-shot examples dos passos de raciocínio desejados a toda mensagem do usuário para o modelo re-ancorar na estrutura a cada turno",
      "Subir a temperature",
      "Trocar de modelo no meio do caminho",
    ],
    c: [0],
    w: "Drift ao longo dos turnos aponta para um system prompt subespecificado, então corrija ali. Empilhar examples de raciocínio em todo turno é custoso e fora do alvo, e temperature ou troca de modelo não tratam drift.",
  },
  {
    d: "Prompt & Context Engineering", pick: 2,
    q: "Quais DOIS destes são exemplos de output constraints, distintos de few-shot examples? (Escolha 2)",
    o: [
      "Especificar uma contagem máxima de palavras e um conjunto obrigatório de campos JSON",
      "Exigir que a resposta omita qualquer preâmbulo e comece direto na resposta",
      "Mostrar três pares input-output resolvidos antes da tarefa real",
      "Explicar a missão da empresa para dar contexto",
    ],
    c: [0, 1],
    w: "Um limite de palavras com conjunto de campos obrigatórios, e uma regra de 'sem preâmbulo', são restrições diretas sobre a forma da saída. Pares resolvidos são few-shot examples e não restrições, e explicar a missão é contexto de fundo, não restrição de forma.",
  },

  // ══════════════════════════ TOOLS & MCPs (6) ══════════════════════════
  {
    d: "Tools & MCPs", pick: 1,
    q: "Uma tool consulta seu banco de dados interno pelo backend; outra lê o texto destacado na aba do navegador do usuário. O que as distingue?",
    o: [
      "A tool de banco é server-side, executada pelo seu backend; a leitora de destaque precisa ser client-side, executada onde o estado do usuário vive",
      "Ambas devem ser server-side, já que tools sempre executam no servidor que hospeda o agente e o estado do navegador é buscado por uma API",
      "Ambas são tools built-in",
      "A diferença é só o formato do schema",
    ],
    c: [0],
    w: "O local de execução segue onde o dado vive: dado de backend é server-side; estado ao vivo do navegador só pode ser lido client-side. Um servidor não vê a seleção in-page do usuário, e isto é uma distinção de execução, não de schema.",
  },
  {
    d: "Tools & MCPs", pick: 1,
    q: "Num harness de agente, uma tool de transferência bancária jamais pode rodar só pela palavra do modelo. Qual padrão de uso de tool se aplica?",
    o: [
      "Um padrão de aprovação: o harness intercepta a chamada e exige confirmação explícita antes de despachá-la",
      "Orientação em nível de prompt: um parágrafo firme no system prompt explicando a gravidade das transferências para o modelo se autorrestringir de forma confiável",
      "Nomear a tool com algo menos convidativo",
      "Baixar a temperature nas chamadas que mencionam dinheiro",
    ],
    c: [0],
    w: "O padrão de aprovação em nível de harness gate o despacho fora da discrição do modelo. Orientação de prompt é probabilística, nome é irrelevante, e temperature não gate execução.",
  },
  {
    d: "Tools & MCPs", pick: 1,
    q: "Um MCP server deve oferecer aos usuários um template 'relatório-semanal' nomeado e parametrizado que eles invocam sob demanda. Qual primitivo do MCP é esse?",
    o: [
      "Um prompt",
      "Uma tool, já que qualquer coisa que o usuário dispara por nome é por definição uma ação que o servidor executa por ele",
      "Um resource",
      "Um transport",
    ],
    c: [0],
    w: "Templates nomeados, parametrizados e invocados pelo usuário são MCP prompts. Tools são ações invocadas pelo modelo, resources são dados legíveis, e um transport é o canal de comunicação.",
  },
  {
    d: "Tools & MCPs", pick: 1,
    q: "Um MCP server expõe um glossário estático grande da empresa que o Claude deve conseguir ler para o contexto quando relevante, sem o modelo precisar invocar uma ação para buscá-lo toda vez. Qual primitivo do MCP encaixa melhor?",
    o: [
      "Um resource",
      "Uma tool, já que qualquer conteúdo que o modelo usa precisa ser buscado por uma tool call explícita",
      "Um prompt template",
      "Uma configuração de transport",
    ],
    c: [0],
    w: "Resources são o primitivo do MCP para expor dados de referência legíveis que o modelo puxa para o contexto. Tools representam ações e não dados de referência passivos, prompts são templates invocados pelo usuário, e transport é o canal de comunicação, não conteúdo.",
  },
  {
    d: "Tools & MCPs", pick: 1,
    q: "Você precisa de câmbio atual dentro das respostas do Claude. A capacidade já existe como um MCP server interno mantido que outros times usam. Construir uma custom tool mesmo assim?",
    o: [
      "Não; conecte o server mantido e gaste seu esforço em outro lugar, aceitando as definições de tool dele no seu contexto",
      "Sim; uma custom tool escrita à mão é sempre preferível a um server compartilhado porque você controla o schema de ponta a ponta e evita uma dependência de rede",
      "Não; cole as taxas de hoje no system prompt toda manhã",
      "Sim, mas só como uma Skill",
    ],
    c: [0],
    w: "Um MCP server compartilhado e mantido é exatamente o caso de reuso: conecte em vez de duplicar. 'Custom é sempre melhor' ignora custo de manutenção, taxas coladas ficam obsoletas na hora, e uma Skill é instrução, não um feed de dados ao vivo.",
  },
  {
    d: "Tools & MCPs", pick: 1,
    q: "Um agente chama uma tool de busca muito mais vezes que uma tool de criação, mesmo quando a criação é a intenção. As descrições delas se sobrepõem. Melhor primeira correção?",
    o: [
      "Reescrever as descrições para cada uma declarar seu propósito distinto e quando NÃO usá-la",
      "Reordenar as tools para a de criação ser listada primeiro, já que o modelo tende a preferir a que aparece antes na lista",
      "Remover a tool de busca",
      "Subir a temperature",
    ],
    c: [0],
    w: "Descrições sobrepostas causam seleção errada de tool, então torne cada descrição distinta com uma condição de exclusão. Ordem da lista não é a alavanca, remover uma tool derruba capacidade, e temperature não ajuda.",
  },

  // ══════════════════════════ SECURITY & SAFETY (5) ══════════════════════════
  {
    d: "Security & Safety", pick: 1,
    q: "Um agente de processamento de documentos lê arquivos enviados por usuários anônimos antes de qualquer revisão humana. Além de isolar o conteúdo não confiável, qual prática reduz o risco de instruções manipulativas embutidas nesses arquivos poderem causar dano?",
    o: [
      "Escopar as ações disponíveis ao agente de forma estreita, para que mesmo uma leitura manipulada não consiga disparar uma operação sensível",
      "Confiar plenamente no conteúdo depois que o arquivo passa por um antivírus, já que malware e prompt injection são a mesma categoria de risco",
      "Aumentar a context window do modelo para ele ler o arquivo inteiro de uma vez",
      "Baixar a temperature ao processar arquivos enviados",
    ],
    c: [0],
    w: "Isolar conteúdo não confiável e escopar estreitamente as ações disponíveis são as duas alavancas que atenuam manipulação embutida. Antivírus trata malware, não injection textual, que é risco distinto, e tamanho de window nada tem a ver com resistência a injection.",
  },
  {
    d: "Security & Safety", pick: 1,
    q: "Um incidente: um usuário digitou instruções para fazer o assistente produzir conteúdo proibido. Outro: uma página buscada carregava texto oculto redirecionando o agente. Como esses diferem?",
    o: [
      "O primeiro é tentativa de jailbreak via input direto do usuário; o segundo é prompt injection via conteúdo terceiro não confiável, e cada um é mitigado numa camada diferente",
      "São o mesmo ataque, já que em ambos texto mudou o comportamento do modelo, então uma mitigação cobre os dois de forma idêntica",
      "O primeiro é inofensivo porque o usuário está autenticado",
      "O segundo é impossível se a página carregou por HTTPS",
    ],
    c: [0],
    w: "Jailbreaks vêm do usuário direto; injection entra por conteúdo não confiável que o sistema busca, e as defesas diferem (política e recusa vs. isolamento e menor privilégio). Não são um ataque só, autenticação não torna abuso inofensivo, e HTTPS nada diz sobre o conteúdo da página.",
  },
  {
    d: "Security & Safety", pick: 2,
    q: "Uma única API key é compartilhada entre dev, staging e produção, guardada numa nota de senha do time. Quais DUAS mudanças importam mais? (Escolha 2)",
    o: [
      "Separar as keys por ambiente, para uma key de dev vazada não conseguir tocar produção",
      "Mover as keys para um secrets manager com controle de acesso e rotação, fora de notas compartilhadas",
      "Renomear a key para o ambiente dela ficar óbvio",
      "Fazer base64 da key dentro da nota",
    ],
    c: [0, 1],
    w: "Keys por ambiente contêm o raio de dano, e um secrets manager adiciona controle de acesso e rotação que uma nota compartilhada não tem. Renomear é cosmético e base64 é codificação, não proteção.",
  },
  {
    d: "Security & Safety", pick: 1,
    q: "Uma requisição chega ao seu painel admin com um cookie de sessão válido. Antes de deixá-la deletar uma conta de usuário, o que você precisa verificar adicionalmente?",
    o: [
      "Autorização: se esta identidade autenticada específica tem permissão para esta ação específica, não meramente se está logada",
      "Nada além; um cookie de sessão válido é prova suficiente de que a ação deve prosseguir",
      "Apenas se a requisição está sobre HTTPS",
      "Apenas se o próprio modelo concorda que a ação parece razoável",
    ],
    c: [0],
    w: "Autenticação prova quem alguém é; autorização checa separadamente se aquela identidade pode executar esta ação específica. Sessão válida sozinha não estabelece permissão, HTTPS protege transporte e não permissão, e o julgamento do modelo não é controle de acesso.",
  },
  {
    d: "Security & Safety", pick: 1,
    q: "Um arquivo .env com a senha do banco foi enviado a um repositório público. Ainda está em uso. Resposta correta?",
    o: [
      "Rotacionar a senha e movê-la para fora do arquivo commitado, para uma variável de ambiente referenciada em runtime",
      "Rotacionar a senha e commitar o novo valor de volta no mesmo .env para nada mais mudar, e então tornar o repo privado",
      "Trocar o banco para OAuth",
      "Adicionar retry com backoff em volta da conexão",
    ],
    c: [0],
    w: "Um segredo enviado está comprometido: rotacione e pare de commitá-lo movendo-o para variável de ambiente. Recommitar mantém o padrão de exposição, tornar o repo privado não desfaz o vazamento, e OAuth ou backoff são irrelevantes.",
  },

  // ══════════════════════════ CLAUDE CODE (2) ══════════════════════════
  {
    d: "Claude Code", pick: 2,
    q: "Existem arquivos CLAUDE.md tanto no nível de usuário (~/.claude) quanto no repo do projeto. Quais DUAS afirmações são verdadeiras? (Escolha 2)",
    o: [
      "Ambos são carregados, com preferências pessoais no nível de usuário e convenções compartilhadas do projeto no repo",
      "O arquivo no nível de projeto é o que os colegas recebem via controle de versão",
      "Só um arquivo pode estar ativo por vez, e o de nível de usuário sempre vence",
      "O arquivo de nível de usuário é commitado ao repo automaticamente",
    ],
    c: [0, 1],
    w: "A hierarquia de CLAUDE.md sobrepõe contexto pessoal de usuário com convenções de projeto versionadas, e é o arquivo do repo que os colegas compartilham. Não são mutuamente exclusivos, e nada commita seu arquivo de usuário por você.",
  },
  {
    d: "Claude Code", pick: 1,
    q: "Um pipeline de CI deve rodar o Claude Code em todo pull request, sem humano envolvido. Qual invocação encaixa?",
    o: [
      "Headless print mode com o prompt passado de forma não interativa",
      "Modo interativo com um expect-script que responde os prompts de confirmação como um operador humano faria",
      "O app desktop num display virtual",
      "Streaming mode numa sessão de terminal anexada",
    ],
    c: [0],
    w: "Headless print mode é a invocação não interativa projetada para CI. Scriptar keystrokes falsos no modo interativo é frágil, e um app desktop ou terminal anexado não é como pipelines rodam.",
  },

  // ══════════════════════════ EVAL, TESTING & DEBUGGING (1) ══════════════════════════
  {
    d: "Eval, Testing & Debugging", pick: 1,
    q: "Um agente de clima reporta a cidade errada. O trace mostra que o modelo chamou get_weather com city='Paris, Texas' quando o usuário perguntou sobre Paris, França; a tool retornou dado correto para o que foi perguntado. Onde está a falha?",
    o: [
      "Na construção de argumento do modelo, uma falha de camada de output, não na tool nem na integração",
      "Na camada de integração, já que o harness deveria ter corrigido o argumento de cidade antes de despachar a chamada",
      "Na tool, que deveria ter adivinhado a cidade pretendida",
      "Na rede entre harness e tool",
    ],
    c: [0],
    w: "O trace isola: o modelo construiu o argumento errado, então a falha é de output do modelo. A tool respondeu honestamente ao que foi perguntado, harnesses não reescrevem argumentos silenciosamente, e a rede entregou tudo corretamente.",
  },
];

// ── util ──
function shuffle(a) {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}
function shuffleOpts(q) {
  const order = shuffle(q.o.map((_, i) => i));
  return { ...q, o: order.map((i) => q.o[i]), c: q.c.map((x) => order.indexOf(x)) };
}
function eq(a, b) {
  if (a.length !== b.length) return false;
  const sa = [...a].sort(), sb = [...b].sort();
  return sa.every((v, i) => v === sb[i]);
}

const WEIGHTS = {
  "Applications & Integration": 33.1,
  "Model Selection & Optimization": 16.8,
  "Agents & Workflows": 14.7,
  "Prompt & Context Engineering": 11.0,
  "Tools & MCPs": 10.6,
  "Security & Safety": 8.1,
  "Claude Code": 3.1,
  "Eval, Testing & Debugging": 2.6,
};

export default function App() {
  const [started, setStarted] = useState(false);
  const [deck, setDeck] = useState([]);
  const [idx, setIdx] = useState(0);
  const [sel, setSel] = useState([]);
  const [checked, setChecked] = useState(false);
  const [results, setResults] = useState([]);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const l = document.createElement("link");
    l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=Spectral:wght@600;700;800&family=IBM+Plex+Sans:wght@400;500;600;700&family=IBM+Plex+Mono:wght@500;600&display=swap";
    document.head.appendChild(l);
    return () => document.head.removeChild(l);
  }, []);

  const begin = () => {
    setDeck(shuffle(Q).map(shuffleOpts));
    setStarted(true); setIdx(0); setSel([]); setChecked(false); setResults([]); setDone(false);
  };

  const total = deck.length;
  const cur = deck[idx];

  const toggle = (i) => {
    if (checked) return;
    if (cur.pick === 1) setSel([i]);
    else setSel((p) => p.includes(i) ? p.filter((x) => x !== i) : p.length < cur.pick ? [...p, i] : p);
  };
  const check = () => {
    if (sel.length !== cur.pick) return;
    setChecked(true);
    setResults((r) => [...r, { correct: eq(sel, cur.c), d: cur.d }]);
  };
  const next = () => {
    if (idx + 1 >= total) setDone(true);
    else { setIdx(idx + 1); setSel([]); setChecked(false); }
  };

  const score = results.filter((r) => r.correct).length;
  const isCorrect = checked && eq(sel, cur.c);

  const byDomain = useMemo(() => {
    const m = {};
    results.forEach((r) => {
      if (!m[r.d]) m[r.d] = { c: 0, t: 0 };
      m[r.d].t++; if (r.correct) m[r.d].c++;
    });
    return m;
  }, [results]);

  // weighted score: cada domínio contribui com seu peso proporcional ao % acertado
  const weightedScore = useMemo(() => {
    let s = 0;
    Object.entries(byDomain).forEach(([d, v]) => {
      s += (WEIGHTS[d] || 0) * (v.c / v.t);
    });
    return Math.round(s);
  }, [byDomain]);

  const shell = {
    minHeight: "100vh", background: C.bg,
    fontFamily: "'IBM Plex Sans', system-ui, sans-serif",
    display: "flex", flexDirection: "column", alignItems: "center",
    padding: "clamp(16px,4vw,44px)", boxSizing: "border-box",
  };
  const card = {
    width: "100%", maxWidth: 760, background: C.panel, color: C.ink,
    borderRadius: 4, padding: "clamp(24px,4vw,44px)", boxSizing: "border-box",
    boxShadow: "0 30px 80px rgba(0,0,0,.5)",
    borderTop: `3px solid ${C.amber}`,
  };
  const eyebrow = {
    fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, letterSpacing: 3,
    textTransform: "uppercase", color: C.amber, fontWeight: 600,
  };

  // ── HERO ──
  if (!started) {
    return (
      <div style={shell}>
        <div style={{ width: "100%", maxWidth: 760, marginBottom: 22 }}>
          <div style={{ ...eyebrow, color: C.amber }}>Mock Exam · Blueprint</div>
          <div style={{ fontFamily: "'Spectral', serif", fontWeight: 800, color: C.panel, fontSize: "clamp(28px,6vw,46px)", lineHeight: 1.05, marginTop: 6 }}>
            Claude Certified Developer
          </div>
          <div style={{ fontFamily: "'Spectral', serif", fontWeight: 600, color: C.amber, fontSize: "clamp(18px,3vw,24px)", fontStyle: "italic" }}>
            Foundations · Simulado ponderado
          </div>
        </div>
        <div style={card}>
          <p style={{ fontSize: 15.5, lineHeight: 1.65, color: "#3a4453", marginTop: 0 }}>
            {Q.length} questões de cenário, sem informação verificável — só raciocínio aplicado.
            A distribuição espelha os <strong>pesos oficiais do exame</strong>, e seu score final é
            calculado de forma <strong>ponderada</strong>: cada domínio vale exatamente o que vale na prova real.
          </p>

          <div style={{ ...eyebrow, marginTop: 26, marginBottom: 12, color: C.slate }}>Distribuição por peso</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
            {Object.entries(WEIGHTS).sort((a, b) => b[1] - a[1]).map(([d, w]) => {
              const n = Q.filter((q) => q.d === d).length;
              return (
                <div key={d} style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div style={{ flex: "0 0 150px", fontSize: 12.5, fontWeight: 600, color: C.slate }}>{d}</div>
                  <div style={{ flex: 1, height: 22, background: "#E7E3D8", borderRadius: 2, overflow: "hidden", position: "relative" }}>
                    <div style={{ width: `${(w / 33.1) * 100}%`, height: "100%", background: `linear-gradient(90deg,${C.slate},${C.sky})` }} />
                  </div>
                  <div style={{ flex: "0 0 78px", textAlign: "right", fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, color: C.slate, fontWeight: 600 }}>
                    {w}% · {n}q
                  </div>
                </div>
              );
            })}
          </div>

          <button onClick={begin} style={{
            width: "100%", marginTop: 30, padding: "16px", borderRadius: 3, border: "none",
            background: C.slate, color: C.panel, fontSize: 15, fontWeight: 700, cursor: "pointer",
            fontFamily: "'IBM Plex Sans', sans-serif", letterSpacing: .3,
          }}>
            Iniciar simulado →
          </button>
          <p style={{ fontSize: 12, color: C.muted, marginTop: 14, marginBottom: 0, textAlign: "center" }}>
            Questões e alternativas embaralhadas. Progresso não é salvo — recarregar reinicia.
          </p>
        </div>
      </div>
    );
  }

  // ── RESULTS ──
  if (done) {
    const raw = Math.round((score / total) * 100);
    const pass = weightedScore >= 72;
    return (
      <div style={shell}>
        <div style={{ width: "100%", maxWidth: 760, marginBottom: 22 }}>
          <div style={eyebrow}>Resultado final</div>
          <div style={{ fontFamily: "'Spectral', serif", fontWeight: 800, color: C.panel, fontSize: "clamp(26px,5vw,40px)", lineHeight: 1.05, marginTop: 6 }}>
            Simulado concluído
          </div>
        </div>
        <div style={card}>
          <div style={{ display: "flex", gap: 24, flexWrap: "wrap", alignItems: "flex-end" }}>
            <div>
              <div style={{ ...eyebrow, color: C.slate }}>Score ponderado</div>
              <div style={{ fontFamily: "'Spectral', serif", fontSize: "clamp(56px,13vw,88px)", fontWeight: 800, lineHeight: 1, color: pass ? C.ok : C.no }}>
                {weightedScore}<span style={{ fontSize: ".4em", color: C.muted }}>%</span>
              </div>
              <div style={{ fontSize: 13.5, fontWeight: 700, color: pass ? C.ok : C.no }}>
                {pass ? "Acima da linha de corte (72%)" : "Abaixo da linha de corte (72%)"}
              </div>
            </div>
            <div style={{ borderLeft: `1px solid #D8D3C6`, paddingLeft: 24 }}>
              <div style={{ ...eyebrow, color: C.muted }}>Bruto</div>
              <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 26, fontWeight: 600, color: C.slate }}>
                {score}/{total}
              </div>
              <div style={{ fontSize: 12.5, color: C.muted }}>{raw}% das questões</div>
            </div>
          </div>

          <div style={{ ...eyebrow, color: C.slate, marginTop: 32, marginBottom: 14 }}>Desempenho por domínio</div>
          {Object.entries(byDomain).sort((a, b) => (WEIGHTS[b[0]] || 0) - (WEIGHTS[a[0]] || 0)).map(([d, v]) => {
            const p = Math.round((v.c / v.t) * 100);
            const good = p >= 72;
            return (
              <div key={d} style={{ marginBottom: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 5 }}>
                  <span style={{ fontWeight: 600, color: C.slate }}>{d} <span style={{ color: C.muted, fontWeight: 500, fontFamily: "'IBM Plex Mono', monospace", fontSize: 11 }}>· peso {WEIGHTS[d]}%</span></span>
                  <span style={{ color: good ? C.ok : C.no, fontWeight: 700, fontFamily: "'IBM Plex Mono', monospace" }}>{v.c}/{v.t}</span>
                </div>
                <div style={{ height: 9, background: "#E7E3D8", borderRadius: 2, overflow: "hidden" }}>
                  <div style={{ width: `${p}%`, height: "100%", background: good ? C.ok : C.no }} />
                </div>
              </div>
            );
          })}

          <button onClick={begin} style={{
            width: "100%", marginTop: 26, padding: "15px", borderRadius: 3, border: "none",
            background: C.slate, color: C.panel, fontSize: 15, fontWeight: 700, cursor: "pointer",
          }}>
            Refazer simulado
          </button>
        </div>
      </div>
    );
  }

  // ── QUESTION ──
  return (
    <div style={shell}>
      <div style={{ width: "100%", maxWidth: 760, marginBottom: 18, display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <div style={eyebrow}>{cur.d}</div>
        <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 13, color: C.panel, fontWeight: 600 }}>
          {String(idx + 1).padStart(2, "0")} / {total}
        </div>
      </div>

      <div style={card}>
        <div style={{ height: 4, background: "#E7E3D8", borderRadius: 2, overflow: "hidden", marginBottom: 24 }}>
          <div style={{ width: `${((idx + (checked ? 1 : 0)) / total) * 100}%`, height: "100%", background: `linear-gradient(90deg,${C.amber},${C.sky})`, transition: "width .4s" }} />
        </div>

        <h2 style={{ fontFamily: "'Spectral', serif", fontSize: "clamp(19px,3vw,24px)", fontWeight: 700, lineHeight: 1.35, margin: "0 0 6px", color: C.slate }}>
          {cur.q}
        </h2>
        {cur.pick > 1 && (
          <div style={{ fontSize: 12.5, color: C.amber, fontWeight: 700, marginBottom: 12, fontFamily: "'IBM Plex Mono', monospace" }}>
            ESCOLHA {cur.pick} · selecionadas {sel.length}
          </div>
        )}
        {cur.pick === 1 && <div style={{ height: 14 }} />}

        <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
          {cur.o.map((opt, i) => {
            const s = sel.includes(i);
            const right = cur.c.includes(i);
            let bg = "#fff", bd = "#DAD5C8", fg = C.ink, mk = null;
            if (!checked && s) { bg = C.skySoft; bd = C.sky; }
            if (checked && right) { bg = C.okSoft; bd = C.ok; fg = "#1c5a46"; mk = "✓"; }
            if (checked && s && !right) { bg = C.noSoft; bd = C.no; fg = C.no; mk = "✗"; }
            return (
              <button key={i} onClick={() => toggle(i)} disabled={checked} style={{
                display: "flex", alignItems: "flex-start", gap: 12, textAlign: "left",
                background: bg, border: `1.5px solid ${bd}`, color: fg, borderRadius: 3,
                padding: "13px 15px", fontSize: 14.5, fontWeight: 500, lineHeight: 1.5,
                cursor: checked ? "default" : "pointer", fontFamily: "'IBM Plex Sans', sans-serif",
              }}>
                <span style={{
                  flexShrink: 0, width: 24, height: 24, marginTop: 1,
                  borderRadius: cur.pick > 1 ? 4 : "50%",
                  border: `1.5px solid ${s || (checked && right) ? bd : "#C3BDAF"}`,
                  background: (checked && right) ? C.ok : (checked && s && !right) ? C.no : s ? C.sky : "#fff",
                  color: "#fff", display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 13, fontWeight: 700,
                }}>
                  {mk || (s && !checked ? "•" : "")}
                </span>
                <span>{opt}</span>
              </button>
            );
          })}
        </div>

        {checked && (
          <div style={{
            marginTop: 18, padding: "15px 17px", borderRadius: 3,
            background: isCorrect ? C.okSoft : C.noSoft,
            borderLeft: `3px solid ${isCorrect ? C.ok : C.no}`,
          }}>
            <div style={{ fontWeight: 700, fontSize: 13.5, color: isCorrect ? "#1c5a46" : C.no, marginBottom: 5, fontFamily: "'IBM Plex Mono', monospace", letterSpacing: 1, textTransform: "uppercase" }}>
              {isCorrect ? "Correto" : "Incorreto"}
            </div>
            <div style={{ fontSize: 14, lineHeight: 1.6, color: "#333" }}>{cur.w}</div>
          </div>
        )}

        <div style={{ marginTop: 22 }}>
          {!checked ? (
            <button onClick={check} disabled={sel.length !== cur.pick} style={{
              width: "100%", padding: "15px", borderRadius: 3, border: "none",
              background: sel.length === cur.pick ? C.slate : "#C3BDAF", color: C.panel,
              fontSize: 15, fontWeight: 700, cursor: sel.length === cur.pick ? "pointer" : "not-allowed",
            }}>
              Verificar resposta
            </button>
          ) : (
            <button onClick={next} style={{
              width: "100%", padding: "15px", borderRadius: 3, border: "none",
              background: C.amber, color: C.ink, fontSize: 15, fontWeight: 700, cursor: "pointer",
            }}>
              {idx + 1 >= total ? "Ver resultado final →" : "Próxima questão →"}
            </button>
          )}
        </div>
      </div>

      <div style={{ marginTop: 14, fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: C.muted }}>
        acertos: {score} · restam: {total - idx - (checked ? 1 : 0)}
      </div>
    </div>
  );
}
