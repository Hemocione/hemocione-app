# Release Follow-ups

Itens de débito técnico identificados durante releases que ficaram para o próximo ciclo. Sempre que abrir um novo bump de versão, dá uma checada aqui antes pra varrer o que dá pra resolver junto.

## Como gerar um release

- **Android:** crie `android/keystore.properties` (gitignored; `storeFile=../hemocione.keystore`, `storePassword`, `keyAlias`, `keyPassword`) e rode `JAVA_HOME=/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home scripts/release-android.sh`. Envie o `app-release.aab` no Play Console.
  - **JDK:** use o `openjdk@21` do brew, que já está no Mac. O `openjdk@23` não existe mais, e o `openjdk` 27 não roda no Gradle 8.14.3 do projeto. Antes do build, confira com `ls /opt/homebrew/opt/openjdk@21`.
  - **`~/.zshrc` do Mac:** ele exporta `JAVA_HOME=/opt/homebrew/opt/openjdk@23`, um diretório que não existe. Num `zsh -l` ou `zsh -i`, esse valor substitui o `JAVA_HOME` passado antes do comando. O Gradle falha com "JAVA_HOME is set to an invalid directory". Faça o `export JAVA_HOME=...` dentro do shell, depois de o perfil carregar.
- **iOS:** no macOS, com o Xcode logado no time `JGY96PPKZK`, rode `scripts/release-ios.sh`. O script faz o archive e o upload para o App Store Connect via `ios/App/ExportOptions.plist`.
- **Play Console e App Store Connect pelo Chrome do Mac (CDP):** a cada nova sessão de depuração remota, o Chrome mostra o pedido "Allow remote debugging". Alguém precisa clicar em "Allow" na tela do Mac. Só uma conexão por vez: feche a anterior antes de abrir outra.

### Ordem dos portões (usada na 0.5.0)

Cada portão só começa depois que o anterior fecha.

1. **Código:** os fixes e o bump de versão vão em PR para `develop`. O rei faz o merge com a palavra do Guima, porque o repo é de produção.
2. **Aprovação:** o Guima aprova a versão num cartão.
3. **Web:** o rei faz o release `develop` → `main` e cria a tag `vX.Y.Z`.
4. **Re-teste Android:** rode o roteiro nativo no emulador, na árvore da tag, com uma conta de dev. Use `-gpu host` em modo headless (`-no-window`). Com `swiftshader`, o emulador trava a página por segundos e gera prints quebrados que não vêm do app. Meça pelo DOM via CDP e guarde print da tela e do WebView. Resultado limpo = nenhum defeito novo.
5. **AAB:** gere o AAB na árvore da tag, com o emulador fechado. Nunca rode Gradle com emulador ou simulador ligado. Confira:
   - `versionCode`, `versionName` e `applicationId` no manifesto mesclado do release;
   - `jarsigner -verify` com o resultado "jar verified.";
   - nenhuma string de dev em nenhum arquivo do AAB: `hemocione-id-dev`, `devHemocioneId`, `.d.hemocione`;
   - tamanho e sha256 do AAB.

   Ocorrência conhecida: a lista de origens do `@hemocione/sdk` 0.4.0 (`chat.d.hemocione.com.br` e `id.d.hemocione.com.br`). Ela é fixa no SDK e foi aceita na 0.5.0. Qualquer outra ocorrência para o release.
6. **Play:** com o GO do rei e o "agora" do Guima, conecte ao Chrome do Mac e espere o "Allow". Abra o Console com `?authuser=` na URL; não clique no seletor de conta. Siga esta ordem: produção, "Criar nova versão", upload do AAB, confira o `versionCode` no Console, notas pt-BR do `docs/release-notes/X.Y.Z.md` sem edição, "Avançar", "Salvar", "Visão geral da publicação". Envie para revisão só se a lista de mudanças tiver apenas esta versão.
7. **iOS:** crie a sessão tmux `release` com `security unlock-keychain ~/Library/Keychains/login.keychain-db && caffeinate -i scripts/release-ios.sh 2>&1 | tee ~/release-ios-X.Y.Z.log`. O Guima digita a senha do keychain. Acompanhe só pelo log e pelo `ps`. Sucesso = "Upload succeeded" e "** EXPORT SUCCEEDED **". Com o build processado, envie a versão no App Store Connect.
8. **Higiene da conexão CDP:** a conexão vê o Chrome inteiro do Guima. Use só abas suas e não leia outras. Mantenha uma conexão aberta durante a loja. No fim de cada loja, feche as suas abas, encerre o processo local da conexão e confira que nenhum processo ficou.

## Pendentes

- **Play "Status da política":** alerta "segmentar API 36" (aplicado em 2026-08-30). A produção já usa API 36; confira se alguma faixa de teste ainda tem um build antigo e desative.

## Histórico

### v0.5.0 — 2026-12-11

- **Conteúdo:** redesenho do app (PRs #111-#114 e o fix da Conta). Notas em `docs/release-notes/0.5.0.md`.
- **Android:** `targetSdkVersion = 36` em `android/variables.gradle`, sem mudança neste release. O AAB novo (versionCode 10) sai com API 36 e limpa o alerta "segmentar API 36" se ele vier de build antigo em faixa de teste.
- **Status:** preparando release (web e lojas).

### v0.4.2 — 2026-10-23

- **Conteúdo:** o Hemárcio guia o doador pelo app. Botões de produto (`showProductLink` no chat) e links de produto abrem a página do app via SDK 0.4.0 (`hemocione-chat:navigate`, `onNavigate` na `/hemarcio`, rotas em `isAppRoute`). O iframe persistente recarrega numa página específica (`utils/persistentIframe.ts`). Notas em `docs/release-notes/0.4.2.md`.
- **Teste:** E2E com bundle estático, chat.d e usuário de dev: botão "Abrir Jogos" → `/jogos`; evento do card no chat → `/events/event/<slug>` com o iframe recarregado.
- **Status:** web em produção (app.hemocione.com.br). Enviada às lojas em 2026-10-26. Play: versionCode 9, 100%, publicada em 2026-10-26. App Store: build 6, "Aguardando revisão", lançamento automático após aprovação (a 0.4.1 está "Pronto para distribuição").
- **Store via CDP:** o Chrome do Mac tem vários perfis. Use o perfil com `guima@hemocione.com.br` (`u/3`); o perfil da Vammo abre a tela de termos do Play.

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
