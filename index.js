const { default: makeWASocket, useMultiFileAuthState } = require('@whiskeysockets/baileys')

async function startBot() {
    const { state, saveCreds } = await useMultiFileAuthState('auth')
    const sock = makeWASocket({
        auth: state,
        printQRInTerminal: true
    })

    sock.ev.on('creds.update', saveCreds)

    // Mensajes
    sock.ev.on('messages.upsert', async (m) => {
        const msg = m.messages[0]
        if (!msg.message || msg.key.fromMe) return

        const from = msg.key.remoteJid
        const text = msg.message.conversation || msg.message.extendedTextMessage?.text || ''

        console.log('Mensaje de', from, ':', text)

        // #hola
        if (text === '#hola') {
            await sock.sendMessage(from, { text: '👋 ¡Hola! Soy tu bot de WhatsApp.' })
        }

        // #gp (info del grupo)
        if (text === '#gp' && from.endsWith('@g.us')) {
            const metadata = await sock.groupMetadata(from)
            const admins = metadata.participants.filter(p => p.admin !== null).length

            const info = `『📊』 Información del grupo:
• Nombre: ${metadata.subject}
• Usuarios: ${metadata.participants.length}
• Admins: ${admins}`

            await sock.sendMessage(from, { text: info })
        }

        // Anti-links
        if (text.includes('http://') || text.includes('https://')) {
            await sock.sendMessage(from, { text: '🚫 No se permiten links en este grupo.' })
            await sock.sendMessage(from, { delete: msg.key })
        }
    })

    // Bienvenida
    sock.ev.on('group-participants.update', async (update) => {
        if (update.action === 'add') {
            for (let user of update.participants) {
                await sock.sendMessage(update.id, { 
                    text: `👋 Bienvenido @${user.split('@')[0]} al grupo 🎉`, 
                    mentions: [user] 
                })
            }
        }
    })
}

startBot()
