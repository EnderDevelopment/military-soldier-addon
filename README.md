# Military Soldiers – Minecraft Bedrock Add-on

Military Soldiers is a Minecraft Bedrock Edition add-on that adds recruitable soldiers with military skins and 3D weapon models. Each soldier spawns with a random weapon (rifle, SMG or rocket launcher), automatically attacks hostile mobs with ranged combat, and can be recruited to follow you around the world and respond to your chat commands, including targeting specific mobs.

## Install

1. Open the packed `.mcaddon` file on any device running Minecraft Bedrock Edition 1.26.40 or later. Minecraft imports both packs automatically.
2. Create or edit a world and activate **both** the behavior pack (Military Soldiers) and the resource pack (Military Soldiers Resources).
3. Make sure the `@minecraft/server` script API (2.9.0) is allowed — Beta APIs do not need to be enabled; the pack declares its own script dependency.
4. Add a 64x64 texture file at `MilitarySoldiers_RP/textures/entity/military_soldier.png` if it is not included in your package. Without it the soldier renders untextured (pink).

## Use

Soldiers spawn naturally in overworld biomes in groups of 1–2, or you can use their spawn egg from the creative inventory.

Recruiting and commanding soldiers is done through chat commands that start with `!`:

1. `!recruit` — recruit the soldier standing within 4 blocks of you. Alternatively, tame a soldier with an iron ingot.
2. `!follow` — all soldiers within 8 blocks start following you.
3. `!stay` — your soldiers within 16 blocks hold their position.
4. `!target zombie` — your soldiers prioritize attacking that mob type (use vanilla names like `zombie`, `skeleton`, `creeper`, or any loaded add-on mob type).
5. `!target clear` — clear the forced target; soldiers resume attacking hostile mobs automatically.

Recruited soldiers follow you, fight the mobs you designate, and you receive a message if one of your soldiers falls in battle. When killed, soldiers drop iron ingots or gunpowder according to their loot table.

---

More Minecraft Bedrock add-on projects by EnderDevelopment: https://github.com/EnderDevelopment

Project page: https://dash.enderdevelopment.com/community/01e901ed-6300-4207-b9fa-2378e60c72de?utm_source=github&utm_medium=readme&utm_campaign=auto_publish&utm_content=01e901ed-6300-4207-b9fa-2378e60c72de
