# Figueira Omegaverso

Aplicativo de viagem entre amigos para Figueira, em Arraial do Cabo. O painel reúne mercado, rateio, contribuição voluntária para o Puri, cuidados da casa, programação e avisos. A interface tem navegação inferior no celular, fotografias locais em WebP e painéis translúcidos.

## Executar no computador

Use Node.js 24 LTS e npm. Instale as versões registradas no lockfile com `npm ci`. Copie `.env.example` para `.env.local` e execute `npm run dev`. Abra o endereço local impresso no terminal.

Para navegar com dados fictícios, defina `DEMO_MODE=true` e mantenha as duas variáveis do Supabase vazias. A prévia permite experimentar os controles administrativos em memória. Recarregar a página descarta as mudanças. Com o banco configurado, o servidor sempre exige autenticação para abrir a viagem.

## Conectar ao Turso

No painel Turso Cloud, crie um banco chamado `figueira-omegaverso`. Copie a URL exibida pelo banco e gere um token de banco com permissão de leitura e escrita. Preencha `TURSO_DATABASE_URL` e `TURSO_AUTH_TOKEN` no arquivo privado `.env.local`. Mantenha `DEMO_MODE=false`.

Execute `npm run turso:setup` na pasta do projeto. O comando cria as tabelas, verifica a leitura e prepara os segredos locais ausentes. Guarde a senha administrativa e o código do grupo mostrados na primeira execução. Você pode repetir o comando com a mesma configuração. Ele preserva a viagem e as credenciais configuradas.

Execute `npm run dev` e entre como administrador. Na Vercel, cadastre a URL, o token, `SESSION_SECRET`, `ADMIN_PASSWORD_HASH`, `INITIAL_GROUP_CODE_HASH` e `DEMO_MODE=false` nas variáveis do projeto e faça novo deploy. O servidor usa o Turso quando uma das variáveis Turso está preenchida. Os registros anteriores do Supabase permanecem no banco de origem. No Turso, as viagens arquivadas ficam em `fig_archives`.

## Configurar o Supabase

1. Crie um projeto no plano Free. Habilite a Data API, com o schema `public` exposto.
2. Execute uma vez o conteúdo de `supabase/migrations/001_viagem.sql` no SQL Editor. A migration cria o schema privado `figueira`, as tabelas, as permissões e as funções RPC. Mantenha `figueira` fora da lista de schemas expostos.
3. Preencha `SUPABASE_URL` com a URL HTTPS do projeto e `SUPABASE_SERVICE_ROLE_KEY` com a chave de servidor `sb_secret_…` ou a chave legada `service_role`. O Next.js acessa a Data API via HTTPS no servidor.
4. Defina `DEMO_MODE=false`. A viagem começa com 21 sugestões de produtos, valores zerados e datas a definir. Os dados iniciais estão em `lib/model.ts`. A primeira alteração persiste a viagem no banco.

A aplicação reúne os dados coletivos da viagem em um documento PostgreSQL com revisão. Uma leitura carrega o painel inteiro. As escritas exigem a revisão e a versão de acesso esperadas. Em conflito, a interface recebe o estado atualizado e pede a revisão da alteração. As chaves primárias indexam o registro ativo, os arquivos e as janelas de tentativas. O limite por coleção é 500 registros e o documento tem limite de 2 MB.

## Administrador e código do grupo

1. Em um terminal particular, execute `npm run segredo`. Guarde a credencial gerada para entrar como administrador e coloque o hash correspondente em `ADMIN_PASSWORD_HASH`. Use o segredo de sessão sugerido em `SESSION_SECRET`.
2. Execute `npm run segredo` novamente para criar uma credencial independente. Coloque o segundo hash em `INITIAL_GROUP_CODE_HASH`. Compartilhe apenas o código de participante com os amigos.
3. Reinicie o servidor. Entre como administrador para definir o período, a quantidade de amigos, o rateio, os dados da casa e os avisos. As edições estão em cada área, com atalhos em Administração.
4. Para trocar o código coletivo, use **Administração → Alterar código do grupo**. A troca invalida imediatamente as sessões do servidor. Em caso de troca de senha administrativa pelo ambiente, altere também `SESSION_SECRET` e faça novo deploy para encerrar os cookies existentes.

As credenciais usam scrypt com sal aleatório. As sessões têm assinatura HMAC, expiram em sete dias e usam cookies HttpOnly e SameSite Strict. Em produção, o cookie exige HTTPS. O servidor verifica origem, sessão, versão, papel e conteúdo a cada ação. A janela de 15 minutos limita as tentativas por tipo de acesso para o pequeno grupo. Tentativas bem-sucedidas liberam a própria vaga.

O banco tem RLS habilitada nas três tabelas e permissões revogadas para `anon` e `authenticated`. As funções de acesso têm `search_path` fixo e execução restrita à função privilegiada. Dados privados e respostas da API usam cache privado. O site envia instruções de não indexação.

## Mercado, Pix e arquivo

- O rateio soma a compra principal e as compras adicionais em centavos inteiros, calcula o valor por pessoa e apresenta a diferença de arredondamento. As despesas de manutenção ficam na área da casa.
- A arrecadação do Puri é atualizada manualmente pelo administrador após a confirmação bancária. A seleção de um valor, a cópia do Pix e o WhatsApp só ajudam o grupo a concluir a operação fora do aplicativo.
- Para usar um QR Pix autorizado, defina `PURI_QR_BASE64` com o PNG ou WebP compacto codificado em Base64, sem prefixo de URL. Em **Para o Puri → Configurar arrecadação**, preencha o caminho `/pix/puri.png` ou `/pix/puri.webp`. A rota exige uma sessão válida. Use uma imagem pequena o suficiente para a cota de variáveis de ambiente da hospedagem. Deixe os dois campos vazios para usar só a chave.
- **Administração → Arquivar e reiniciar** exige digitar `ARQUIVAR`. O banco arquiva o documento anterior e cria a nova viagem na mesma transação. O organizador pode consultar os arquivos pelo SQL Editor com `select id, created_at, doc from figueira.archives order by created_at desc;`. Os arquivos contêm informações privadas da viagem.
- Os botões de WhatsApp preparam a mensagem. O participante escolhe o destinatário e confirma o envio.

## Publicar na Vercel Hobby

1. Importe o repositório pelo painel da Vercel e escolha o preset Next.js. Use a raiz que contém `package.json` e a versão 24.x do Node.
2. Adicione as variáveis de produção acima em **Settings → Environment Variables**. Deixe `DEMO_MODE=false` no ambiente que contém os dados da viagem.
3. Faça o deploy e acesse a URL HTTPS. Valide o login do grupo e do administrador, sugira um produto em uma janela e confirme sua leitura em outra após recarregar. Atualizações de variáveis de ambiente exigem novo deploy.
4. Para uma prévia pública fictícia em outro ambiente, use `DEMO_MODE=true` e remova as variáveis do Supabase desse ambiente.

## Custos e limites

A aplicação foi dimensionada para uma viagem pequena. As fotos são arquivos estáticos, a contagem regressiva roda no navegador e as alterações retornam os dados atualizados. A leitura das mudanças de outros participantes ocorre ao recarregar ou ao resolver uma edição concorrente. Não há conexão Realtime permanente, cron ou serviço de pagamento.

O Hobby atende projetos pessoais dentro das cotas de transferência e execução. A disponibilidade pode ser limitada quando uma cota se esgota. Consulte as condições e as cotas atuais antes da viagem. [Vercel Hobby](https://vercel.com/docs/plans/hobby)

O Supabase Free inclui 500 MB de banco por projeto e a tabela de cotas lista 5 GB de saída. Projetos com pouca atividade podem ser pausados após sete dias. O painel permite reativá-los. Guarde uma exportação própria dos dados importantes. [Cotas do Supabase](https://supabase.com/docs/guides/platform/billing-on-supabase) · [Disponibilidade no plano Free](https://supabase.com/docs/guides/deployment/going-into-prod)

## Verificação

```sh
npm run lint
npm run typecheck
npm test
npm run build
```

A suíte cobre cálculos, divisão, validação, permissões, sessão e rotação. Os testes de banco executam a migration em PostgreSQL local em memória com PGlite e verificam acesso, revisão concorrente, bloqueio de tentativas e arquivamento.

Para o teste de interface, abra a prévia demonstrativa com `npm run dev`, instale o Google Chrome e execute `npm run test:ui` em outro terminal. Defina `TEST_URL` para indicar o endereço da prévia (por padrão, `http://127.0.0.1:3100`). O teste percorre as oito áreas entre 320 e 1440 px.

Consulte os autores, licenças, fontes e adaptações em [Créditos das fotografias](./CREDITOS.md).
