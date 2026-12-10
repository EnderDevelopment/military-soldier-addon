import { world, system } from "@minecraft/server";

// Per-player recruitment state: soldierId -> playerId
const followers = new Map();

function findSoldier(id) {
  for (const dim of ["overworld", "nether", "the_end"]) {
    try {
      const d = world.getDimension(dim);
      const e = d.getEntity(id);
      if (e) return e;
    } catch (err) {}
  }
  return undefined;
}

function reply(player, msg) {
  player.sendMessage(msg);
}

function pickRandomWeapon(soldier) {
  try {
    soldier.triggerEvent("mil:pick_weapon");
  } catch (err) {}
}

system.runInterval(() => {
  // Re-apply weapon choice to newly spawned soldiers and keep recruits close
  for (const player of world.getAllPlayers()) {
    // nothing per-tick for now; events handle weapon choice
  }
}, 100);

world.afterEvents.entitySpawn.subscribe((event) => {
  const entity = event.entity;
  if (!entity || entity.typeId !== "mil:military_soldier") return;
  // Random weapon variant (rifle / smg / rocket launcher) via entity event
  system.runTimeout(() => pickRandomWeapon(entity), 2);
});

world.afterEvents.playerSpawn.subscribe((event) => {
  if (event.initialSpawn) {
    event.player.sendMessage("§a[Military Soldiers]§r Commands: !target <mob> | !target clear | !follow | !stay | !recruit");
  }
});

world.afterEvents.chatSend.subscribe((event) => {
  const message = event.message.trim();
  if (!message.startsWith("!")) return;
  event.sendToTargets = false;
  const player = event.sender;
  const parts = message.slice(1).split(/\s+/);
  const cmd = parts[0].toLowerCase();
  const arg = parts.slice(1).join(" ").toLowerCase();

  if (cmd === "recruit") {
    const near = player.dimension.getEntities({
      location: player.location,
      maxDistance: 4,
      type: "mil:military_soldier"
    });
    if (near.length === 0) {
      reply(player, "§cNo soldier within 4 blocks. Get close and try !recruit.");
      return;
    }
    const soldier = near[0];
    followers.set(soldier.id, player.id);
    try { soldier.triggerEvent("mil:start_follow"); } catch (err) {}
    reply(player, "§aSoldier recruited! He will follow you. Use !stay to hold position.");
    return;
  }

  if (cmd === "follow") {
    const near = player.dimension.getEntities({
      location: player.location,
      maxDistance: 8,
      type: "mil:military_soldier"
    });
    if (near.length === 0) {
      reply(player, "§cNo soldier within 8 blocks.");
      return;
    }
    for (const soldier of near) {
      followers.set(soldier.id, player.id);
      try { soldier.triggerEvent("mil:start_follow"); } catch (err) {}
    }
    reply(player, "§a" + near.length + " soldier(s) now following you.");
    return;
  }

  if (cmd === "stay") {
    const near = player.dimension.getEntities({
      location: player.location,
      maxDistance: 16,
      type: "mil:military_soldier"
    });
    if (near.length === 0) {
      reply(player, "§cNo soldier within 16 blocks.");
      return;
    }
    let count = 0;
    for (const soldier of near) {
      if (followers.get(soldier.id) === player.id || near.length === 1) {
        followers.delete(soldier.id);
        try { soldier.triggerEvent("mil:stop_follow"); } catch (err) {}
        count++;
      }
    }
    reply(player, "§e" + count + " soldier(s) holding position.");
    return;
  }

  if (cmd === "target") {
    if (arg === "clear" || arg === "none") {
      world.setDynamicProperty("mil:forced_target_" + player.id, "");
      reply(player, "§eTarget cleared. Soldiers resume attacking hostile mobs.");
      return;
    }
    if (!arg) {
      reply(player, "§cUsage: !target <mob type, e.g. zombie> | !target clear");
      return;
    }
    let type = arg;
    if (!type.includes(":")) type = "minecraft:" + type;
    // Validate that the mob type exists by scanning nearby loaded entities
    let known = false;
    for (const dim of ["overworld", "nether", "the_end"]) {
      try {
        const d = world.getDimension(dim);
        for (const e of d.getEntities()) {
          if (e.typeId === type) { known = true; break; }
        }
      } catch (err) {}
      if (known) break;
    }
    if (!known) {
      reply(player, "§cUnknown mob '" + arg + "'. Use a vanilla type like zombie, skeleton, creeper.");
      return;
    }
    world.setDynamicProperty("mil:forced_target_" + player.id, type);
    reply(player, "§aYour soldiers now prioritize targeting " + type + ".");
    return;
  }

  reply(player, "§cUnknown command. Use !target, !follow, !stay or !recruit.");
});

// Combat system: recruited soldiers shoot the player's forced target,
// keep follow behavior alive and notify the player about kills.
system.runInterval(() => {
  for (const [soldierId, playerId] of followers) {
    const soldier = findSoldier(soldierId);
    if (!soldier || !soldier.isValid()) {
      followers.delete(soldierId);
      continue;
    }
    const player = world.getAllPlayers().find((p) => p.id === playerId);
    if (!player) continue;
    const forced = world.getDynamicProperty("mil:forced_target_" + playerId);
    if (typeof forced !== "string" || forced === "") continue;
    // Find the nearest forced-target mob and let the shooter AI lock on by
    // damaging behavior; we nudge by marking the target family is not
    // possible at runtime, so we apply direct combat: soldier shoots it.
    let best;
    let bestDist = 32;
    for (const e of soldier.dimension.getEntities({
      location: soldier.location,
      maxDistance: 32,
      type: forced
    })) {
      const dist = Math.sqrt(
        (e.location.x - soldier.location.x) ** 2 +
        (e.location.y - soldier.location.y) ** 2 +
        (e.location.z - soldier.location.z) ** 2
      );
      if (dist < bestDist) { bestDist = dist; best = e; }
    }
    if (best) {
      const dmg = bestDist > 12 ? 5 : 3;
      try { best.applyDamage(dmg, { cause: "entityAttack", damagingEntity: soldier }); } catch (err) {}
    }
  }
}, 40);

world.afterEvents.entityDie.subscribe((event) => {
  const dead = event.deadEntity;
  if (!dead) return;
  for (const [soldierId, playerId] of followers) {
    if (soldierId !== dead.id) continue;
    const player = world.getAllPlayers().find((p) => p.id === playerId);
    if (player) {
      const killer = event.damageSource && event.damageSource.damagingEntity;
      if (killer && killer.id === soldierId) return;
      player.sendMessage("§7Your soldier fell in battle.");
    }
    followers.delete(soldierId);
  }
});
