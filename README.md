# Oficina — controle de ferramentas

Aplicação para registrar a saída e a devolução de ferramentas da oficina, com consulta do último mecânico que utilizou cada ferramenta.

React 19 com TypeScript 5, Vite 7 e Tailwind CSS 4. Use Node.js 22.12 ou superior.

## Comandos

- `npm ci` — instala as dependências
- `npm run dev` — inicia o desenvolvimento
- `npm run typecheck` — valida os tipos
- `npm run build` — gera a versão de produção na pasta `dist`
- `npm run preview` — confere a produção localmente

## Banco de dados (Supabase)

As tabelas ficam no esquema `public`:

- `ferramentas` — nome, código, categoria e local de guarda
- `mecanicos` — nome, matrícula e setor
- `movimentacoes` — ferramenta, mecânico, data e hora de saída, data e hora de devolução e observações

Regras garantidas pelo banco:

- só existe uma saída em aberto por ferramenta (índice único parcial em `movimentacoes`);
- `registrar_saida(ferramenta, mecanico, observacao)` grava a data e a hora da saída no servidor e recusa ferramenta já em uso;
- `registrar_devolucao(movimentacao, observacao)` grava a data e a hora da devolução no servidor e recusa devolução repetida.

O aplicativo usa a API REST do Supabase (`src/lib/supabase.ts`). Configure as variáveis de ambiente em um arquivo `.env` na raiz do projeto (fora do controle de versão), ou no painel do servidor de deploy:

- `VITE_SUPABASE_URL` — endereço do projeto, no formato `https://<projeto>.supabase.co`
- `VITE_SUPABASE_ANON_KEY` — chave pública do projeto (`anon` ou `publishable`)

Os dois valores ficam em **Project Settings → API**, no painel do Supabase. Exemplo de `.env`:

```
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-publica-anon
```

A chave pública vai para o navegador; nunca use a chave `service_role` (secreta) no aplicativo.

As variáveis são lidas no momento da compilação: depois de alterá-las, gere a versão de novo (`npm run build`, ou um novo deploy).

Sem essas variáveis, o aplicativo usa a URL e a chave pública definidas em `src/lib/credenciais.ts` (é assim que a prévia deste projeto se conecta ao banco). Em outro ambiente, prefira as variáveis de ambiente.

Quando nenhuma das duas opções está disponível, o aplicativo continua funcionando, mas os dados ficam salvos só no navegador daquele aparelho, e o menu lateral mostra o aviso "Sem banco configurado" com o botão "Como conectar ao banco".

A estrutura do banco está em `supabase/schema.sql`. Ela já existe no projeto vinculado e o script pode ser executado de novo sem apagar dados.

## Zerar os dados

`supabase/zerar.sql` apaga todas as ferramentas, mecânicos e movimentações e mantém a estrutura do banco. Para usar, abra o SQL Editor do painel do Supabase, cole o conteúdo do arquivo e execute. Não há como desfazer.

## Fluxo de trabalho com Git

1. Crie uma branch para cada mudança: `git checkout -b ajuste/nome-da-mudanca`
2. Faça commits pequenos: `git add .` e `git commit -m "Descreva a mudança"`
3. Envie a branch: `git push -u origin ajuste/nome-da-mudanca`
4. Abra um pull request para a `main` e teste a prévia antes de mesclar

`node_modules`, `dist` e arquivos `.env` não vão para o repositório (veja `.gitignore`).

## Deploy

Ligue o repositório do GitHub ao Vercel ou ao Netlify: cada push na `main` publica uma nova versão. Cadastre `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` nas variáveis de ambiente do projeto de deploy.
