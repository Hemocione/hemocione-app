# Release Follow-ups

Itens de débito técnico identificados durante releases que ficaram para o próximo ciclo. Sempre que abrir um novo bump de versão, dá uma checada aqui antes pra varrer o que dá pra resolver junto.

## Como gerar um release

- **Android:** crie `android/keystore.properties` (gitignored) com a configuração local de assinatura e rode `JAVA_HOME=/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home scripts/release-android.sh`. Envie o `app-release.aab` no Play Console.
  - **JDK:** use o `openjdk@21` do brew, que já está no Mac. O `openjdk@23` não existe mais, e o `openjdk` 27 não roda no Gradle 8.14.3 do projeto. Antes do build, confira com `ls /opt/homebrew/opt/openjdk@21`.
  - **`~/.zshrc` do Mac:** ele exporta `JAVA_HOME=/opt/homebrew/opt/openjdk@23`, um diretório que não existe. Em shell interativo (`zsh -i`, como o terminal normal do Mac), esse valor substitui o `JAVA_HOME` passado antes do comando. O Gradle falha com "JAVA_HOME is set to an invalid directory". Faça o `export JAVA_HOME=...` dentro do shell, depois de o perfil carregar.
- **iOS:** no macOS, com o Xcode logado no time de assinatura da App Store, rode `scripts/release-ios.sh`. O script faz o archive e o upload para o App Store Connect via `ios/App/ExportOptions.plist`.
- **Play Console e App Store Connect pelo Chrome do Mac (CDP):** a cada nova sessão de depuração remota, o Chrome mostra o pedido "Allow remote debugging". Alguém precisa clicar em "Allow" na tela do Mac. Só uma conexão por vez: feche a anterior antes de abrir outra.
- **Teste nativo antes do upload:** rode o emulador Android com `-gpu host` (pode ser headless, `-no-window`). Com `swiftshader`, o emulador trava a página por segundos e gera capturas quebradas que não vêm do app.
- **Conferência do AAB:** `jarsigner -verify` deve dar "jar verified.", e nenhum arquivo do AAB deve conter identificador de ambiente de desenvolvimento, nome de desenvolvedor nem caminho pessoal (a lista exata fica na verificação interna, fora do repositório).

## Pendentes

- **Play "Status da política":** alerta "segmentar API 36" (aplicado em 2026-08-30). A produção já usa API 36; confira se alguma faixa de teste ainda tem um build antigo e desative.

## Histórico

### v0.5.1 — (em preparo)

- **Conteúdo:** ponte nativa de geolocalização no iOS (`ios/App/App/GeolocationBridge.js`, `GeolocationBridge.swift` e `MainViewController.swift`): o WKWebView mostrava "localhost" porque o app roda em `capacitor://localhost`; a ponte responde só a iframes de `https://ondedoar.hemocione.com.br` e `https://copa.hemocione.com.br`. Android sem mudança: já usa o diálogo nativo com o nome do app. Chip de conquistas (#118). Notas em `docs/release-notes/0.5.1.md`.
- **Teste:** (a preencher)
- **Status:** (a preencher)

### v0.5.0 — 2026-12-11

- **Conteúdo:** redesenho do app (PRs #111-#114, o fix de alinhamento da Conta, o ajuste dos rótulos da barra e o fix da rolagem horizontal da gaveta "Mais"). Notas em `docs/release-notes/0.5.0.md`.
  - Logo e barra de topo novas; barra inferior com Início, Doações, Conquistas, Conta e Mais.
  - Início com o estado da doação, um resumo e os avisos.
  - Doações por ano, com o status de cada uma; Registrar doação com busca de hemocentro.
  - Conta reorganizada em seções; mais contraste e textos que se ajustam à fonte grande do sistema.
- **Android:** `targetSdkVersion = 36` em `android/variables.gradle`, sem mudança neste release. AAB com versionCode 10 (0.5.0), enviado ao Google Play em 2026-12-11, produção, rollout 100%, publicação gerenciada desativada, notas pt-BR de `docs/release-notes/0.5.0.md`. Status: publicada em 2026-12-11 (a listagem pública mostra a 0.5.0).
- **iOS:** versão 0.5.0, build 7, arquivada em 2026-12-11 e enviada à revisão da App Store no mesmo dia. Status: publicada em 2026-12-12 (a listagem pública mostra a 0.5.0; lançamento automático após a aprovação).
- **Teste:** emulador Android API 36 (`-gpu host`) com conta de dev: Início, Doações, Registrar com teclado, Conta com teclado, gaveta "Mais" a 411 px e com fonte do sistema a 200%, Jogos e voltar. iOS não testado em simulador.
- **Para a 0.5.1:** histórico da gaveta "Mais" ao fechar, cor do valor do Gênero, chip de conquistas em tela pequena (#118) e rótulos da barra com fonte a 200%.

### v0.4.2 — 2026-10-23

- **Conteúdo:** o Hemárcio guia o doador pelo app. Botões de produto (`showProductLink` no chat) e links de produto abrem a página do app via SDK 0.4.0 (`hemocione-chat:navigate`, `onNavigate` na `/hemarcio`, rotas em `isAppRoute`). O iframe persistente recarrega numa página específica (`utils/persistentIframe.ts`). Notas em `docs/release-notes/0.4.2.md`.
- **Teste:** E2E com bundle estático, chat.d e usuário de dev: botão "Abrir Jogos" → `/jogos`; evento do card no chat → `/events/event/<slug>` com o iframe recarregado.
- **Status:** web em produção (app.hemocione.com.br). Enviada às lojas em 2026-10-26. Play: versionCode 9, 100%, publicada em 2026-10-26. App Store: build 6, "Aguardando revisão", lançamento automático após aprovação (a 0.4.1 está "Pronto para distribuição").
- **Store via CDP:** o Chrome do Mac pode ter vários perfis. Abra o Console pelo perfil que tem acesso ao Play Console e escolha a conta pela URL; não troque de perfil pela interface.

### v0.4.1 — 2026-10-23

- **Conteúdo:** botão do Hemárcio na home conforme o status de doação, com pergunta automática nos dois casos (`app.proxima-doacao` para quem ainda não pode doar, `app.duvidas` para os demais; SDK 0.2.1). Som dos jogos no iPhone: iframe dos jogos delega `microphone` para o WebKit aceitar `navigator.audioSession.type = "playback"` (chave de silencioso). Notas em `docs/release-notes/0.4.1.md`.
- **Status:** Play: versionCode 8, 100%, em análise (a 0.4.0 já tinha sido aprovada e publicada). App Store: a 0.4.0 foi removida da revisão ("Rejeitado pelo desenvolvedor"), a versão virou 0.4.1 com build 5, "Aguardando revisão" (2026-10-23).
- **Pendente:** conferir o som dos jogos num iPhone real com a chave de silencioso ligada. No Android não foi achada causa no código.
- **Store via CDP:** o Chrome do Mac pede "Allow remote debugging" a cada nova sessão; uma conexão por vez.

### v0.4.0 — 2026-10-22

- **Conteúdo:** Hemárcio no app — menu e página `/hemarcio` (chat inline do `@hemocione/sdk` 0.2.0 vendorizado), ponte `hemocione:open-hemarcio`/`hemarcio-capable` para os produtos embutidos, botão "Quando posso doar de novo?" na home. Notas em `docs/release-notes/0.4.0.md`.
- **Teste:** emulador Android (API 35) com conta de dev: home, menu, chat logado com pergunta e resposta, teclado, Jogos embutido. iOS não testado em aparelho (dono liberou pelo resultado do Android).
- **Status:** enviada para revisão em 2026-10-22 nas duas lojas. Play: versionCode 7, lançamento 100%, publicação gerenciada desativada. App Store: build 4, "Aguardando revisão", lançamento automático após aprovação. A 0.3.0 já estava "Pronto para distribuição" (no ar) na Apple e ativa no Play.
- **Build Android no Mac:** `openjdk@23` saiu do brew (`openjdk` virou 27). Usado `JAVA_HOME=/opt/homebrew/Cellar/openjdk/23.0.2/libexec/openjdk.jdk/Contents/Home`. `tmux` no Mac fica em `/opt/homebrew/bin/tmux` (fora do PATH do SSH).

### v0.3.0 — 2026-10-21

- **Conteúdo:** Hemárcio (avatar gamificado), Conquistas, menus Jogos, Instituições e Ajuda Aí, permissão de localização. Notas em `docs/release-notes/0.3.0.md`.
- **Follow-ups resolvidos:** `NSLocationWhenInUseUsageDescription` (entrou antes, com a localização dos embeds); `ITSAppUsesNonExemptEncryption=false`; `signingConfig` lendo `android/keystore.properties`.
- **Status:** enviada para revisão em 2026-10-21 nas duas lojas. Play: versionCode 6, lançamento 100%, publicação gerenciada desativada. App Store: build 3, lançamento automático após aprovação.
- **Declarações de localização:** Play "Segurança dos dados" (coletada, não compartilhada, opcional, funcionalidade do app) e App Store "Privacidade do app" (funcionalidade do app, vinculada à identidade, sem rastreamento).
- **Apple:** contrato do Developer Program aceito em 2026-10-21.
- **versionCode 5 queimado:** o Play acusou 7 aparelhos sem GPS. O fix (`uses-feature ... required=false`) exigiu novo upload, e um versionCode enviado não volta a ser aceito.

### v0.2.1 — 2026-05-09

- **Conteúdo:** upgrade Capacitor 7 → 8; remoção temporária do item "Vestir a Camisa" do menu lateral.
- **Status:** submetida para review nas duas stores (Play Console production + App Store Connect, manual release).
- **Caveats observados durante o release:**
  - ⚠️ ITMS-90683 (location usage description) — vide item 1.
  - ⚠️ Pergunta de export compliance respondida manualmente no App Store Connect — vide item 2.
  - ⚠️ Build Android via GUI — vide item 3.
  - 🛠️ Cap 8 exige JDK 21+. Local default é 1.8; usado `JAVA_HOME=/opt/homebrew/opt/openjdk@23` ad hoc para o build Android.
  - 🛠️ Xcode 26 + `-destination 'generic/platform=iOS Simulator'` falha em build com erro de TBD x86_64. Workaround: usar destination concreto. Não afeta archive (que usa device slices).
