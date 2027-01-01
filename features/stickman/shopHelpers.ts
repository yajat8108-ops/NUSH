import { ArcherAudio } from '@/lib/archerAudio';
import {
  CONFIG,
  COSMETICS,
  COSMETIC_PACKS,
  SPELL_UPGRADE_META,
  getCosmetic,
  getSpellUpgradeCost,
  getUpgradeCost,
  type ActiveSpellId,
  type CosmeticSlot,
  type SaveData,
  type UpgradeId,
} from '@/lib/archerConfig';

export interface ShopDeps {
  saveRef: React.MutableRefObject<SaveData>;
  simRef: React.MutableRefObject<any>;
  equalStatsRef: React.MutableRefObject<boolean>;
  updateSave: (updater: (prev: SaveData) => SaveData) => void;
}

export function createShopHelpers({ saveRef, simRef, equalStatsRef, updateSave }: ShopDeps) {
  const buyUpgrade = (id: UpgradeId) => {
    const prev = saveRef.current;
    const u = CONFIG.upgrades.find((item) => item.id === id)!;
    const lvl = prev.levels[id] || 0;
    if (lvl >= u.maxLvl) {
      ArcherAudio.error();
      return;
    }
    const cost = getUpgradeCost(id, lvl);
    if (prev.coins < cost) {
      ArcherAudio.error();
      return;
    }
    ArcherAudio.upgrade();
    updateSave((cur) => {
      const curLvl = cur.levels[id] || 0;
      const curCost = getUpgradeCost(id, curLvl);
      if (curLvl >= u.maxLvl || cur.coins < curCost) return cur;
      return {
        ...cur,
        coins: cur.coins - curCost,
        levels: { ...cur.levels, [id]: curLvl + 1 },
      };
    });
  };

  const buyOrEquipCosmetic = (slot: CosmeticSlot, id: string) => {
    const item = getCosmetic(slot, id);
    const cur = saveRef.current;
    const owned = cur.ownedCosmetics?.includes(id) || item.cost === 0;
    if (owned) {
      ArcherAudio.click();
      updateSave((s) => ({
        ...s,
        equipped: { ...s.equipped, [slot]: id },
      }));
      return;
    }
    if (cur.coins < item.cost) {
      ArcherAudio.error();
      return;
    }
    ArcherAudio.upgrade();
    updateSave((s) => {
      if (s.ownedCosmetics?.includes(id) || s.coins < item.cost) return s;
      return {
        ...s,
        coins: s.coins - item.cost,
        ownedCosmetics: [...(s.ownedCosmetics || []), id],
        equipped: { ...s.equipped, [slot]: id },
      };
    });
  };

  const buyOrEquipPack = (packId: string) => {
    const pack = COSMETIC_PACKS.find((p) => p.id === packId);
    if (!pack) return;
    const cur = saveRef.current;
    const itemIds = Object.values(pack.items);
    const allOwned = itemIds.every((id) => cur.ownedCosmetics?.includes(id));
    if (allOwned) {
      ArcherAudio.click();
      updateSave((s) => ({
        ...s,
        equipped: { ...s.equipped, ...pack.items },
      }));
      return;
    }
    if (cur.coins < pack.packCost) {
      ArcherAudio.error();
      return;
    }
    ArcherAudio.upgrade();
    updateSave((s) => {
      const ownedNow = itemIds.every((id) => s.ownedCosmetics?.includes(id));
      if (ownedNow || s.coins < pack.packCost) return s;
      return {
        ...s,
        coins: s.coins - pack.packCost,
        ownedCosmetics: Array.from(new Set([...(s.ownedCosmetics || []), ...itemIds])),
        equipped: { ...s.equipped, ...pack.items },
      };
    });
  };

  const getSpellLvl = (sp: ActiveSpellId): number =>
    simRef.current.isPvp && equalStatsRef.current ? 0 : (saveRef.current.spellLevels?.[sp] || 0);

  const buySpellUpgrade = (spell: ActiveSpellId) => {
    const prev = saveRef.current;
    const meta = SPELL_UPGRADE_META[spell];
    const lvl = prev.spellLevels?.[spell] || 0;
    if (lvl >= meta.maxLvl) {
      ArcherAudio.error();
      return;
    }
    const cost = getSpellUpgradeCost(spell, lvl);
    if (prev.coins < cost) {
      ArcherAudio.error();
      return;
    }
    ArcherAudio.upgrade();
    updateSave((cur) => {
      const curLvl = cur.spellLevels?.[spell] || 0;
      const curCost = getSpellUpgradeCost(spell, curLvl);
      if (curLvl >= meta.maxLvl || cur.coins < curCost) return cur;
      return {
        ...cur,
        coins: cur.coins - curCost,
        spellLevels: { ...cur.spellLevels, [spell]: curLvl + 1 },
      };
    });
  };

  // Keyboard shortcuts (including smooth A/D & ArrowLeft/ArrowRight walking + Space/W jump!)
  return { buyUpgrade, buyOrEquipCosmetic, buyOrEquipPack, getSpellLvl, buySpellUpgrade };
}