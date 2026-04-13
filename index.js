const { Client, GatewayIntentBits, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
require("./db");
const User = require("./model");

const client = new Client({
    intents: [GatewayIntentBits.Guilds]
});

function formatTime(seconds) {
    const giorni = Math.floor(seconds / 86400);
    seconds %= 86400;

    const ore = Math.floor(seconds / 3600);
    seconds %= 3600;

    const minuti = Math.floor(seconds / 60);
    const sec = seconds % 60;

    return `${giorni}g ${ore}h ${minuti}m ${sec}s`;
}

client.once('ready', async () => {
    console.log(`Bot online: ${client.user.tag}`);

    const channel = client.channels.cache.get("1493284576079122554");

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("timbra").setLabel("🟢 Timbra").setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId("stimbra").setLabel("🔴 Stimbra").setStyle(ButtonStyle.Danger),
        new ButtonBuilder().setCustomId("info").setLabel("ℹ️ Info").setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId("lista").setLabel("📋 In Servizio").setStyle(ButtonStyle.Secondary)
    );

    if (channel) {
        channel.send({
            content: "**👨‍⚕️ Benvenuto medico dell'EMS**\nPer entrare in servizio utilizza i bottoni qui sotto.",
            components: [row]
        });
    }
});

client.on("interactionCreate", async interaction => {
    if (!interaction.isButton()) return;

    let user = await User.findOne({ userId: interaction.user.id });
    if (!user) user = await User.create({ userId: interaction.user.id });

    if (interaction.customId === "timbra") {
        if (user.lastStart) return interaction.reply({ content: "Sei già in servizio!", ephemeral: true });

        user.lastStart = Date.now();
        await user.save();

        return interaction.reply({ content: "🟢 Sei entrato in servizio!", ephemeral: true });
    }

    if (interaction.customId === "stimbra") {
        if (!user.lastStart) return interaction.reply({ content: "Non sei in servizio!", ephemeral: true });

        const durata = Math.floor((Date.now() - user.lastStart) / 1000);

        user.totalTime += durata;
        user.lastStart = null;
        await user.save();

        return interaction.reply({
            content: `🔴 Uscito dal servizio\nTempo sessione: ${formatTime(durata)}`,
            ephemeral: true
        });
    }

    if (interaction.customId === "info") {
        let totale = user.totalTime;

        if (user.lastStart) {
            totale += Math.floor((Date.now() - user.lastStart) / 1000);
        }

        return interaction.reply({
            content: `⏱ Tempo totale: ${formatTime(totale)}`,
            ephemeral: true
        });
    }

    if (interaction.customId === "lista") {
        const attivi = await User.find({ lastStart: { $ne: null } });

        if (!attivi.length) {
            return interaction.reply({ content: "Nessun medico in servizio", ephemeral: true });
        }

        let msg = "👨‍⚕️ Medici in servizio:\n";

        for (let u of attivi) {
            msg += `<@${u.userId}>\n`;
        }

        return interaction.reply({ content: msg, ephemeral: true });
    }
});

client.login(process.env.DISCORD_TOKEN);