require('dotenv').config();
const {
  Client,
  GatewayIntentBits,
  Collection,
  REST,
  Routes,
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  PermissionFlagsBits,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
} = require('discord.js');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

// ==========================================
// SLASH COMMANDS REGISTRATION
// ==========================================
const commands = [
  new SlashCommandBuilder()
    .setName('setup-ticket')
    .setDescription('Pasang panel ticket di channel ini (Admin only)')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  new SlashCommandBuilder()
    .setName('close')
    .setDescription('Tutup ticket ini'),

  new SlashCommandBuilder()
    .setName('add-user')
    .setDescription('Tambahkan user ke ticket ini')
    .addUserOption(option =>
      option.setName('user').setDescription('User yang ingin ditambahkan').setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName('remove-user')
    .setDescription('Hapus user dari ticket ini')
    .addUserOption(option =>
      option.setName('user').setDescription('User yang ingin dihapus').setRequired(true)
    ),
];

// ==========================================
// BOT READY EVENT
// ==========================================
client.once('ready', async () => {
  console.log(`✅ Bot online sebagai ${client.user.tag}`);
  console.log(`📋 Servers: ${client.guilds.cache.size}`);

  // Register slash commands
  const rest = new REST({ version: '10' }).setToken(process.env.BOT_TOKEN);
  try {
    await rest.put(
      Routes.applicationCommands(client.user.id),
      { body: commands.map(cmd => cmd.toJSON()) }
    );
    console.log('✅ Slash commands registered!');
  } catch (error) {
    console.error('❌ Error registering commands:', error);
  }

  client.user.setActivity('🎫 Ticket Support', { type: 3 });
});

// ==========================================
// INTERACTION HANDLER
// ==========================================
client.on('interactionCreate', async (interaction) => {
  // SLASH COMMANDS
  if (interaction.isChatInputCommand()) {
    await handleSlashCommand(interaction);
  }

  // BUTTONS
  if (interaction.isButton()) {
    await handleButton(interaction);
  }

  // MODALS
  if (interaction.isModalSubmit()) {
    await handleModal(interaction);
  }
});

// ==========================================
// SLASH COMMAND HANDLER
// ==========================================
async function handleSlashCommand(interaction) {
  const { commandName } = interaction;

  if (commandName === 'setup-ticket') {
    await setupTicketPanel(interaction);
  }

  if (commandName === 'close') {
    await closeTicket(interaction);
  }

  if (commandName === 'add-user') {
    await addUserToTicket(interaction);
  }

  if (commandName === 'remove-user') {
    await removeUserFromTicket(interaction);
  }
}

// ==========================================
// SETUP TICKET PANEL
// ==========================================
async function setupTicketPanel(interaction) {
  const embed = new EmbedBuilder()
    .setTitle('🎫 Sistem Ticket Support')
    .setDescription(
      '**Butuh bantuan? Buat ticket!**\n\n' +
      '📌 Klik tombol di bawah untuk membuat ticket baru.\n' +
      '📝 Jelaskan masalah Anda dan tim kami akan segera membantu.\n\n' +
      '⚠️ *Jangan buat ticket untuk hal yang tidak perlu.*'
    )
    .setColor(0x5865F2)
    .setFooter({ text: 'Ticket System • Powered by Bot' })
    .setTimestamp();

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('create_ticket')
      .setLabel('📩 Buat Ticket')
      .setStyle(ButtonStyle.Primary),
  );

  await interaction.channel.send({ embeds: [embed], components: [row] });
  await interaction.reply({ content: '✅ Panel ticket berhasil dipasang!', ephemeral: true });
}

// ==========================================
// BUTTON HANDLER
// ==========================================
async function handleButton(interaction) {
  const { customId } = interaction;

  if (customId === 'create_ticket') {
    // Show modal for ticket reason
    const modal = new ModalBuilder()
      .setCustomId('ticket_modal')
      .setTitle('Buat Ticket Baru');

    const subjectInput = new TextInputBuilder()
      .setCustomId('ticket_subject')
      .setLabel('Subjek Ticket')
      .setPlaceholder('Contoh: Laporan bug, Pertanyaan, dll')
      .setStyle(TextInputStyle.Short)
      .setRequired(true)
      .setMaxLength(100);

    const descriptionInput = new TextInputBuilder()
      .setCustomId('ticket_description')
      .setLabel('Deskripsi Masalah')
      .setPlaceholder('Jelaskan masalah Anda secara detail...')
      .setStyle(TextInputStyle.Paragraph)
      .setRequired(true)
      .setMaxLength(1000);

    modal.addComponents(
      new ActionRowBuilder().addComponents(subjectInput),
      new ActionRowBuilder().addComponents(descriptionInput)
    );

    await interaction.showModal(modal);
  }

  if (customId === 'close_ticket') {
    await closeTicket(interaction);
  }

  if (customId === 'confirm_close') {
    await confirmCloseTicket(interaction);
  }

  if (customId === 'cancel_close') {
    await interaction.update({
      content: '❌ Penutupan ticket dibatalkan.',
      embeds: [],
      components: [],
    });
  }
}

// ==========================================
// MODAL HANDLER - CREATE TICKET
// ==========================================
async function handleModal(interaction) {
  if (interaction.customId === 'ticket_modal') {
    const subject = interaction.fields.getTextInputValue('ticket_subject');
    const description = interaction.fields.getTextInputValue('ticket_description');

    await createTicketChannel(interaction, subject, description);
  }
}

// ==========================================
// CREATE TICKET CHANNEL
// ==========================================
async function createTicketChannel(interaction, subject, description) {
  const guild = interaction.guild;
  const user = interaction.user;

  // Check if user already has an open ticket
  const existingTicket = guild.channels.cache.find(
    ch => ch.name === `ticket-${user.username.toLowerCase().replace(/[^a-z0-9]/g, '')}` && ch.type === ChannelType.GuildText
  );

  if (existingTicket) {
    return interaction.reply({
      content: `❌ Anda sudah memiliki ticket yang terbuka! ${existingTicket}`,
      ephemeral: true,
    });
  }

  // Find or create ticket category
  let category = guild.channels.cache.find(
    ch => ch.name === '📋 Tickets' && ch.type === ChannelType.GuildCategory
  );

  if (!category) {
    category = await guild.channels.create({
      name: '📋 Tickets',
      type: ChannelType.GuildCategory,
      permissionOverwrites: [
        {
          id: guild.id,
          deny: [PermissionFlagsBits.ViewChannel],
        },
      ],
    });
  }

  // Create ticket channel
  const ticketChannel = await guild.channels.create({
    name: `ticket-${user.username.toLowerCase().replace(/[^a-z0-9]/g, '')}`,
    type: ChannelType.GuildText,
    parent: category.id,
    permissionOverwrites: [
      {
        id: guild.id,
        deny: [PermissionFlagsBits.ViewChannel],
      },
      {
        id: user.id,
        allow: [
          PermissionFlagsBits.ViewChannel,
          PermissionFlagsBits.SendMessages,
          PermissionFlagsBits.ReadMessageHistory,
          PermissionFlagsBits.AttachFiles,
        ],
      },
      {
        id: client.user.id,
        allow: [
          PermissionFlagsBits.ViewChannel,
          PermissionFlagsBits.SendMessages,
          PermissionFlagsBits.ManageChannels,
        ],
      },
    ],
  });

  // Add staff role permission if configured
  if (process.env.STAFF_ROLE_ID) {
    await ticketChannel.permissionOverwrites.create(process.env.STAFF_ROLE_ID, {
      ViewChannel: true,
      SendMessages: true,
      ReadMessageHistory: true,
    });
  }

  // Send ticket info embed
  const ticketEmbed = new EmbedBuilder()
    .setTitle(`🎫 Ticket: ${subject}`)
    .setDescription(
      `**Dibuat oleh:** ${user}\n` +
      `**Tanggal:** <t:${Math.floor(Date.now() / 1000)}:F>\n\n` +
      `**📝 Deskripsi:**\n${description}`
    )
    .setColor(0x57F287)
    .setFooter({ text: `Ticket ID: ${ticketChannel.id}` })
    .setTimestamp();

  const closeRow = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('close_ticket')
      .setLabel('🔒 Tutup Ticket')
      .setStyle(ButtonStyle.Danger),
  );

  await ticketChannel.send({
    content: `${user} Selamat datang di ticket Anda!${process.env.STAFF_ROLE_ID ? ` <@&${process.env.STAFF_ROLE_ID}>` : ''}`,
    embeds: [ticketEmbed],
    components: [closeRow],
  });

  await interaction.reply({
    content: `✅ Ticket berhasil dibuat! Silakan cek ${ticketChannel}`,
    ephemeral: true,
  });
}

// ==========================================
// CLOSE TICKET
// ==========================================
async function closeTicket(interaction) {
  const channel = interaction.channel;

  // Check if this is a ticket channel
  if (!channel.name.startsWith('ticket-')) {
    return interaction.reply({
      content: '❌ Command ini hanya bisa digunakan di channel ticket!',
      ephemeral: true,
    });
  }

  const confirmEmbed = new EmbedBuilder()
    .setTitle('⚠️ Konfirmasi Tutup Ticket')
    .setDescription('Apakah Anda yakin ingin menutup ticket ini?\nChannel akan dihapus dalam 10 detik setelah konfirmasi.')
    .setColor(0xED4245);

  const confirmRow = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('confirm_close')
      .setLabel('✅ Ya, Tutup')
      .setStyle(ButtonStyle.Danger),
    new ButtonBuilder()
      .setCustomId('cancel_close')
      .setLabel('❌ Batal')
      .setStyle(ButtonStyle.Secondary),
  );

  if (interaction.isButton()) {
    await interaction.reply({ embeds: [confirmEmbed], components: [confirmRow] });
  } else {
    await interaction.reply({ embeds: [confirmEmbed], components: [confirmRow] });
  }
}

// ==========================================
// CONFIRM CLOSE TICKET
// ==========================================
async function confirmCloseTicket(interaction) {
  const channel = interaction.channel;

  // Generate transcript
  const messages = await channel.messages.fetch({ limit: 100 });
  const transcript = messages
    .reverse()
    .map(msg => `[${msg.createdAt.toLocaleString('id-ID')}] ${msg.author.tag}: ${msg.content || '[embed/attachment]'}`)
    .join('\n');

  // Find the ticket creator from channel name
  const closedEmbed = new EmbedBuilder()
    .setTitle('🔒 Ticket Ditutup')
    .setDescription(
      `**Ditutup oleh:** ${interaction.user}\n` +
      `**Tanggal:** <t:${Math.floor(Date.now() / 1000)}:F>\n` +
      `**Total Pesan:** ${messages.size}`
    )
    .setColor(0xED4245)
    .setTimestamp();

  await interaction.update({
    embeds: [closedEmbed],
    components: [],
    content: '🔒 Ticket ini akan dihapus dalam **10 detik**...',
  });

  // Send transcript to log channel if exists
  const logChannel = interaction.guild.channels.cache.find(
    ch => ch.name === 'ticket-logs'
  );

  if (logChannel) {
    const logEmbed = new EmbedBuilder()
      .setTitle(`📜 Transcript: #${channel.name}`)
      .setDescription(`Ditutup oleh ${interaction.user.tag}`)
      .setColor(0xFEE75C)
      .setTimestamp();

    // Send transcript as file
    const buffer = Buffer.from(transcript, 'utf-8');
    await logChannel.send({
      embeds: [logEmbed],
      files: [{
        attachment: buffer,
        name: `transcript-${channel.name}.txt`,
      }],
    });
  }

  // Delete channel after 10 seconds
  setTimeout(async () => {
    try {
      await channel.delete('Ticket closed');
    } catch (err) {
      console.error('Error deleting channel:', err);
    }
  }, 10000);
}

// ==========================================
// ADD USER TO TICKET
// ==========================================
async function addUserToTicket(interaction) {
  const channel = interaction.channel;

  if (!channel.name.startsWith('ticket-')) {
    return interaction.reply({
      content: '❌ Command ini hanya bisa digunakan di channel ticket!',
      ephemeral: true,
    });
  }

  const user = interaction.options.getUser('user');

  await channel.permissionOverwrites.create(user.id, {
    ViewChannel: true,
    SendMessages: true,
    ReadMessageHistory: true,
  });

  await interaction.reply({
    content: `✅ ${user} telah ditambahkan ke ticket ini.`,
  });
}

// ==========================================
// REMOVE USER FROM TICKET
// ==========================================
async function removeUserFromTicket(interaction) {
  const channel = interaction.channel;

  if (!channel.name.startsWith('ticket-')) {
    return interaction.reply({
      content: '❌ Command ini hanya bisa digunakan di channel ticket!',
      ephemeral: true,
    });
  }

  const user = interaction.options.getUser('user');

  await channel.permissionOverwrites.delete(user.id);

  await interaction.reply({
    content: `✅ ${user} telah dihapus dari ticket ini.`,
  });
}

// ==========================================
// LOGIN
// ==========================================
client.login(process.env.BOT_TOKEN);
