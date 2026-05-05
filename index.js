const {
  Client,
  GatewayIntentBits,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} = require("discord.js");

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent]
});

// ===== CONFIG =====
const TOKEN = process.env.TOKEN;

const MOD_CHANNEL = "ISI_ID_MOD";
const PUBLIC_CHANNEL = "ISI_ID_PUBLIC";
const LOG_CHANNEL = "ISI_ID_LOG";

// ===== DATA =====
let confessId = 1;
let replyId = 1;
const pending = new Map();

// ===== USER COMMAND =====
client.on("messageCreate", async (msg) => {
  if (msg.author.bot) return;

  // CONFESS
  if (msg.content.startsWith("!confess ")) {
    const content = msg.content.slice(9);

    if (content.length > 300) return msg.reply("Terlalu panjang!");

    const id = confessId++;

    pending.set(`confess_${id}`, {
      type: "confess",
      content,
      user: msg.author
    });

    const embed = new EmbedBuilder()
      .setTitle(`Confession Awaiting Review (#${id})`)
      .setDescription(`"${content}"`)
      .setColor("Yellow");

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId(`approve_confess_${id}`).setLabel("Approve").setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId(`deny_confess_${id}`).setLabel("Deny").setStyle(ButtonStyle.Danger),
      new ButtonBuilder().setCustomId(`denyreason_confess_${id}`).setLabel("Deny w/ reason").setStyle(ButtonStyle.Secondary)
    );

    const mod = await client.channels.fetch(MOD_CHANNEL);
    mod.send({ embeds: [embed], components: [row] });

    msg.reply("Confess masuk review 👀");
  }

  // REPLY
  if (msg.content.startsWith("!reply ")) {
    const args = msg.content.split(" ");
    const target = args[1];
    const content = args.slice(2).join(" ");

    const id = replyId++;

    pending.set(`reply_${id}`, {
      type: "reply",
      content,
      user: msg.author,
      target
    });

    const embed = new EmbedBuilder()
      .setTitle(`Reply Awaiting Review (#${id})`)
      .setDescription(`"${content}"\n\nOriginal Confession: #${target}`)
      .setColor("Yellow");

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId(`approve_reply_${id}`).setLabel("Approve").setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId(`deny_reply_${id}`).setLabel("Deny").setStyle(ButtonStyle.Danger)
    );

    const mod = await client.channels.fetch(MOD_CHANNEL);
    mod.send({ embeds: [embed], components: [row] });

    msg.reply("Reply masuk review 👀");
  }
});

// ===== BUTTON HANDLER =====
client.on("interactionCreate", async (i) => {
  if (!i.isButton()) return;

  const [action, type, id] = i.customId.split("_");
  const key = `${type}_${id}`;
  const data = pending.get(key);

  if (!data) return i.reply({ content: "Data hilang", ephemeral: true });

  // APPROVE
  if (action === "approve") {

    if (type === "confess") {
      const pubEmbed = new EmbedBuilder()
        .setTitle(`Anonymous Confession (#${id})`)
        .setDescription(`"${data.content}"`)
        .setColor("Purple");

      const pub = await client.channels.fetch(PUBLIC_CHANNEL);
      await pub.send({ embeds: [pubEmbed] });

      const logEmbed = new EmbedBuilder()
        .setTitle(`Confession Approved (#${id})`)
        .setDescription(`"${data.content}"`)
        .addFields(
          { name: "User", value: data.user.tag },
          { name: "ID", value: data.user.id }
        )
        .setColor("Green");

      const log = await client.channels.fetch(LOG_CHANNEL);
      await log.send({ embeds: [logEmbed] });
    }

    if (type === "reply") {
      const pubEmbed = new EmbedBuilder()
        .setTitle(`Confession Reply (#${id})`)
        .setDescription(`"${data.content}"\n\nReply to #${data.target}`)
        .setColor("Blue");

      const pub = await client.channels.fetch(PUBLIC_CHANNEL);
      await pub.send({ embeds: [pubEmbed] });

      const logEmbed = new EmbedBuilder()
        .setTitle(`Reply Approved (#${id})`)
        .setDescription(`"${data.content}"`)
        .addFields(
          { name: "User", value: data.user.tag },
          { name: "ID", value: data.user.id }
        )
        .setColor("Green");

      const log = await client.channels.fetch(LOG_CHANNEL);
      await log.send({ embeds: [logEmbed] });
    }

    pending.delete(key);
    i.update({ content: "✅ Approved", embeds: [], components: [] });
  }

  // DENY
  if (action === "deny") {
    pending.delete(key);
    i.update({ content: "❌ Denied", embeds: [], components: [] });
  }

  // DENY WITH REASON
  if (action === "denyreason") {
    pending.delete(key);
    i.update({ content: "❌ Denied (with reason)", embeds: [], components: [] });
  }
});

// ===== READY =====
client.once("ready", () => {
  console.log(`Login sebagai ${client.user.tag}`);
});

// ===== ERROR SAFE =====
process.on("unhandledRejection", console.error);
process.on("uncaughtException", console.error);

client.login(TOKEN);
