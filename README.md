# TriaOrto+ | Saúde na Palma da Mão (app mobile)

Aplicativo mobile em **React Native (Expo)** do Projeto Integrador **Saúde na Palma da Mão**, da disciplina de Coding: Mobile. O app ajuda o paciente com dores ortopédicas a descobrir qual especialidade procurar (pré-triagem com IA) e a marcar a consulta, e dá ao profissional e ao administrador as telas para gerenciar agenda e cadastros.

Usa o mesmo back-end do MVP web:
- API: https://backend-saude-na-palma-da-mao-express.onrender.com/api/v1
- Documentação (Swagger): https://backend-saude-na-palma-da-mao-express.onrender.com/api/v1/docs
- Repositório do back-end: https://github.com/evencioneto/backend-saude-na-palma-da-mao-express

> **Atenção:** o back-end está no plano gratuito do Render e "dorme" quando fica parado. A primeira chamada pode levar cerca de 1 minuto. O app mostra um aviso de carregamento lento e espera até 70 segundos antes de dar erro.

## Funcionalidades

### Paciente
- Cadastro, login e recuperação da sessão ao reabrir o app
- Início com atalhos, busca de clínicas, especialidades e profissionais
- Detalhes de clínica, especialidade e profissional
- **Pré-triagem com IA:** formulário de sintomas, resultado com a especialidade sugerida e alerta de urgência, e chatbot **TrIA** para conversar
- **Agendamento em 6 passos** (especialidade, clínica, profissional, data, horário e confirmação), com opção de iniciar direto do resultado da pré-triagem
- Minhas consultas: próximas e histórico, cancelamento (com antecedência mínima de 24 h) e reagendamento
- Avisos sobre consultas, com preferências de notificação
- Perfil: editar dados, trocar senha e **acessibilidade** (tamanho do texto e tema claro/escuro)

### Profissional de saúde
- Início com as consultas do dia e agenda por data
- Cancelar consulta com justificativa e tela de confirmação
- Disponibilidade: ver e adicionar horários de atendimento
- Histórico de consultas, avisos e perfil

### Administrador
- Início com relatório e indicadores
- Cadastro, edição e ativação de clínicas, especialidades e profissionais
- Lista de pacientes, agendamentos do dia e cancelamentos
- Exportação do relatório (compartilhar em CSV), avisos e perfil

## Tecnologias

- Expo SDK 58, React Native 0.88, React 19
- React Navigation (native stack e bottom tabs)
- AsyncStorage (sessão e preferências locais)
- @expo/vector-icons (ícones)
- JavaScript, sem biblioteca de estado externa (contexto do React e hooks próprios)

## Como rodar

Requisitos: Node.js 20 ou superior, npm e o app **Expo Go** no celular (ou um emulador Android/iOS).

```bash
git clone https://github.com/igorbarbosaws/front-end-saude-na-palma-da-mao-react-native.git
cd front-end-saude-na-palma-da-mao-react-native
npm install
npx expo start
```

Leia o QR code com o Expo Go (Android) ou com a câmera (iOS). Celular e computador precisam estar na mesma rede. Se aparecer tela branca ou comportamento estranho, limpe o cache:

```bash
npx expo start -c
```

Outros comandos: `npm run android`, `npm run ios` e `npm run web`.

### Configuração

Tudo fica em `src/config.js`:

| Constante | Para que serve |
|---|---|
| `API_URL` | endereço da API (altere para apontar para outro servidor) |
| `REQUEST_TIMEOUT_MS` | tempo máximo de espera por chamada (70 s, por causa do Render) |
| `SLOW_NOTICE_MS` | tempo até mostrar o aviso de carregamento lento |
| `DATAHORA_OFFSET_MIN` | ajuste de fuso, se um agendamento de teste aparecer deslocado |

Não há chaves secretas no app. A chave da IA fica só no servidor.

## Gerar o APK (Android)

```bash
npx eas-cli login
npx eas-cli build:configure
npx eas-cli build -p android --profile preview
```

No `eas.json`, o perfil `preview` deve usar `"android": { "buildType": "apk" }`. Ao final, o terminal mostra o link para baixar o APK.

**Link do APK:** _preencher após gerar o build_

## Estrutura do projeto

```
App.js                       provedores (sessão, acessibilidade) e navegação
src/config.js                URL da API e tempos limite
src/theme.js                 cores (claro/escuro), espaçamentos e useTema()
src/core/                    http (único ponto com fetch), session, datetime, máscaras,
                             acessibilidade, catálogo, triagem, status
src/mappers/                 converte o JSON da API (snake_case) para o formato do app
src/services/                uma função por operação da API
src/hooks/useCarregar.js     useCarregar e useAcao (carregar dados e executar ações)
src/components/              ui.js, comum.js e componentes compartilhados
src/navigation/              navegador público e um navegador por perfil
src/screens/                 publica/, paciente/, profissional/ e admin/
ROTAS.md                     nomes das rotas e parâmetros de navegação
```

Fluxo de dependência: `screens` → `services` → `core/http`. Só `core/http.js` chama `fetch`. Cada perfil tem o próprio navegador, e `ROTAS.md` lista as rotas e os parâmetros combinados entre as telas.

## Decisões de projeto

- **Sessão:** token JWT guardado em memória e no AsyncStorage; o app restaura o login ao abrir.
- **Um navegador por perfil:** paciente, profissional e administrador veem abas e telas diferentes, escolhidas pelo tipo do usuário.
- **Acessibilidade:** alvos de toque de no mínimo 48 px, texto ampliável, tema claro/escuro e rótulos de acessibilidade nos botões. O público inclui pessoas idosas.
- **Filtros no cliente:** a API não filtra por parâmetros, então o app carrega as listas e cruza os dados localmente (`core/catalogo.js`).
- **Conflito de horário:** o app confere antes de agendar e trata a resposta 409 do servidor.
- **Cancelamento:** muda o status para `CANCELADO`; a justificativa fica na observação da consulta.
- **Avisos:** não há push. Os avisos são calculados no app a partir das consultas, e as preferências ficam no aparelho.
- **Pré-triagem:** o app chama `POST /pre-triagem/conversar` no back-end. Se a rota não estiver disponível, usa regras locais para sugerir a especialidade.

## Equipe

| Integrante | Parte |
|---|---|
| Evencio Vasconcelos | Base do app, navegação, paciente: catálogo e perfil |
| Igor Barbosa | Paciente: pré-triagem e chatbot TrIA |
| Paulo | Paciente: agendamento, minhas consultas e avisos |
| Mayara (Maya) | Profissional: agenda, disponibilidade, histórico e perfil |
| Estevão | Administrador: clínicas e especialidades |
| Danilo | Administrador: profissionais, pacientes, agendamentos e cancelamentos |
| Edson | Back-end, IA da pré-triagem e entrega |

## Fluxo de trabalho no Git

- `main`: versão estável, atualizada por pull request vindo da `develop`
- `develop`: branch de testes do grupo
- `feat/<assunto>`: uma branch por tarefa, criada a partir da `develop`, com pull request para a `develop` e revisão de outra pessoa

## Contas para teste

| Perfil | E-mail | Senha |
|---|---|---|
| Paciente | _severina@severina.com_ | _12345678_ |
| Profissional | _clebermaciel@clebermaciel.com_ | _04568828473_ |
| Administrador | _admin@admin.com_ | _admin12345_ |

## Licença

Veja o arquivo [LICENSE](LICENSE).
