# Tablet como servidor de impressão (Bluetooth/USB) — app-community#2164

Um tablet Android com o app fica ligado a uma impressora térmica ESC/POS (por Bluetooth ou USB/OTG)
e imprime o que os outros dispositivos (outros tablets, celulares, navegador, ERP) mandam. É a mesma
estrutura da impressora IP: spool no backend, aviso por WebSocket, impressão e ack. Só mudou o
destino final do dado.

## Como funciona

1. **Cadastro.** A impressora é um device de tipo `PRINT`/`PRINTER` (tela *Devices → Impressora*).
   Em *Como a impressora está ligada* escolha `Bluetooth no tablet` ou `USB no tablet`; no campo de
   endereço vai o MAC Bluetooth (`AA:BB:CC:DD:EE:FF`) ou o USB `vendorId:productId` (hex, ex.
   `1fc9:2016`). *Device responsável* = o tablet ligado à impressora. No tablet, o botão *Buscar
   impressoras neste aparelho* lista as pareadas/conectadas e preenche o endereço. A config
   `print-network-transport` guarda `tcp-raw` (padrão, IP), `bluetooth-spp` ou `usb-escpos`;
   `print-width-dots` (padrão 576) é a largura do papel.
2. **Envio.** O botão de imprimir cria o spool para o device da impressora (pedidos, caixa,
   etiquetas...). O backend avisa por WebSocket o tablet responsável (`print-network-manager-device`).
   Etiquetas já prontas em ESC/POS vão por `POST /print/raw` (`{device, people, content(base64)}`),
   que cai no mesmo spool e no mesmo aviso. Não há tabela nova: a fila é o `spool`/`file` existente.
3. **Recebimento.** O `PrintService` do tablet (sempre montado no app) lê o spool aberto dos devices
   que ele gerencia, decodifica (acentos em `cp850` por padrão, `ESC t` no início do trabalho),
   envia pelo módulo nativo `ThermalPrinter`, corta o papel e só então confirma
   (`PUT /print/{id}/done`). Falha de envio não confirma: o trabalho continua aberto na fila.
4. **Reconexão.** O módulo nativo mantém uma conexão por impressora e reabre uma vez se a escrita
   falhar (impressora desligada, fora de alcance, cabo trocado). O WebSocket reconecta sozinho e, com
   ele fora, o app consulta o spool a cada poucos segundos.
5. **Status.** Rota `PrintServer` (botão *Abrir servidor de impressão deste aparelho* na tela da
   impressora): WebSocket online/offline, tamanho da fila, conexão e papel de cada impressora
   (`DLE EOT 4`, quando a impressora responde) e *Imprimir teste* (com acentos e corte).

## Botão de imprimir: remota ou local

O seletor lista as impressoras da empresa com o destino: `Local (este aparelho)` (impressora ligada
ao próprio aparelho), `Remota (tablet X)` (ligada a outro tablet, via WebSocket) e `Rede (IP)`.
Na tela de etiquetas do Mercado Livre há também *Navegador (PDF)*. Local = o trabalho vai direto
para a impressora do aparelho, sem passar pela API; remota = vai pelo spool.

## Biblioteca nativa (decisão)

O app é **Expo gerenciado com prebuild no CI** (`expo prebuild` + plugins de config em
`with*.js`, templates Kotlin em `plugins/*/templates`). Em vez de uma lib de terceiros para BLE/SPP
(sem manutenção para RN 0.81 e sem USB), foi criado o plugin **`withThermalPrinter`**, no mesmo
padrão de `withBackgroundRuntime`/`withLauncherMode`: gera o módulo Kotlin `ThermalPrinter`
(Bluetooth clássico SPP, que é o perfil da "BlueTooth Printer" de 80 mm, e USB host na interface de
classe impressora), registra o pacote no `MainApplication` e adiciona as permissões
(`BLUETOOTH_CONNECT`, `BLUETOOTH`/`BLUETOOTH_ADMIN` até Android 11) e `uses-feature` opcionais.
Sem dependência npm nova, sem alterar o build. Só Android; no navegador a impressão local fica
indisponível (use a impressora de um tablet).

Limites conhecidos: com o app fechado/tela apagada o JS não roda (o serviço de background só fala
TCP) — deixe o tablet com o app aberto (modo kiosk/launcher mantém a tela ligada); BLE-only
(Bluetooth 4.0 sem SPP) não é coberto; o MAC é digitado ou escolhido na lista de pareados.

## Testes

- `ui-common`: `npm run test:thermal-printer` (ESC/POS: raster, corte, code page, status do papel),
  `npm run test:print-routing`; jest `src/tests/react/print/printerTransport.test.js`.
- `app-community`: jest `src/tests/plugins/thermalPrinter.test.js` (plugin e templates).
- `api-platform-common`: `tests/Service/PrintServiceRawTest.php`.
- Não testado sem hardware: impressão real por Bluetooth e USB, permissão USB no aparelho, status de
  papel na GoldenSky GS-FJ80M-UB, reconexão com a impressora desligada. Roteiro: cadastrar a
  impressora no tablet, imprimir o teste, mandar um pedido de outro aparelho, desligar/ligar a
  impressora e mandar de novo.
