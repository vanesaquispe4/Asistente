const {
    default: makeWASocket,
    useMultiFileAuthState,
    fetchLatestBaileysVersion,
    DisconnectReason
} = require("@whiskeysockets/baileys");
const qrcode = require("qrcode-terminal");
const fs = require("fs");

async function conectarWhatsapp() {
    const { state, saveCreds } = await useMultiFileAuthState("auth_info_baileys");
    const { version } = await fetchLatestBaileysVersion();

    const sock = makeWASocket({ version, auth: state });

    sock.ev.on("creds.update", saveCreds);

    // Manejo de conexión
    sock.ev.on("connection.update", ({ connection, lastDisconnect, qr }) => {
        if (qr) {
            console.log("📱 Escanea este QR con tu WhatsApp:");
            qrcode.generate(qr, { small: true });
        }

        if (connection === "open") {
            console.log("✅ Conectado a WhatsApp");
        }

        if (connection === "close") {
            const reason = lastDisconnect?.error?.output?.statusCode;
            console.log("❌ Conexión cerrada:", reason);

            if (reason === DisconnectReason.loggedOut) {
                fs.rmSync("auth_info_baileys", { recursive: true, force: true });
                console.log("🔄 Sesión eliminada. Reintentando conexión...");
                conectarWhatsapp();
            } else {
                console.log("🔄 Reintentando conexión en 5 segundos...");
                setTimeout(conectarWhatsapp, 5000);
            }
        }
    });

    // Manejo de mensajes entrantes
    sock.ev.on("messages.upsert", async ({ messages, type }) => {
        const msg = messages[0];
        if (!msg.message || msg.key.fromMe) return;

        const sender = msg.key.remoteJid;
        const id = msg.key.id;
        const msgType = Object.keys(msg.message)[0];
        const content = msg.message[msgType];

        // Extraer texto si existe
        let text = "";
        if (msgType === "conversation") text = msg.message.conversation;
        else if (msgType === "extendedTextMessage") text = msg.message.extendedTextMessage.text;
        else if (msgType === "imageMessage" && msg.message.imageMessage.caption) text = msg.message.imageMessage.caption;
        else if (msgType === "documentMessage" && msg.message.documentMessage.caption) text = msg.message.documentMessage.caption;

        // Mostrar detalles en consola
        console.log(" ID del mensaje:", id);
        console.log(" Tipo de mensaje:", msgType);
        console.log(" Contenido del mensaje:", content);
        console.log(" Texto extraído:", text);
      if (type !='notify'|| messages.keys.fromMe || id.includes("@g.us")|| id.includes("@broadcast")){
        return
      }
        if (!text) return;

        try {
            await sock.sendMessage(sender, { text: "👋 Hola soy un bot!,en que te puedo ayudar: " });
            console.log("✅ Respuesta enviada");
        } catch (err) {
            console.log("❌ Error al enviar respuesta:", err);
        }
    });
}

conectarWhatsapp();