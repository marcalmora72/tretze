'use strict';

const Rules = (() => {
  const COLORS = ['r', 'b', 'g', 'v'];
  const validId = id => Number.isInteger(id) && id >= 0 && id < 106;

  function tile(id) {
    return id >= 104 ? { j: true } : { c: COLORS[Math.floor(id / 26)], n: id % 13 + 1 };
  }

  function newDeck() {
    const deck = Array.from({ length: 106 }, (_, id) => id);
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
  }

  function analyzeSet(ids) {
    if (!Array.isArray(ids) || ids.length < 3) return { ok: false, err: 'Mínim 3 fitxes' };
    if (!ids.every(validId) || new Set(ids).size !== ids.length) return { ok: false, err: 'Fitxes incorrectes o repetides' };
    const stars = ids.filter(id => tile(id).j);
    const tiles = ids.filter(id => !tile(id).j);
    const first = tile(tiles[0]);
    if (ids.length <= 4 && tiles.every(id => tile(id).n === first.n) &&
        new Set(tiles.map(id => tile(id).c)).size === tiles.length) {
      return { ok: true, ordered: [...tiles, ...stars], points: first.n * ids.length };
    }
    if (ids.length <= 13 && tiles.every(id => tile(id).c === first.c)) {
      const byNumber = new Map(tiles.map(id => [tile(id).n, id]));
      if (byNumber.size === tiles.length) {
        const min = Math.min(...byNumber.keys());
        const max = Math.max(...byNumber.keys());
        const start = Math.max(1, max - ids.length + 1);
        if (start <= min && start + ids.length - 1 <= 13) {
          let joker = 0;
          let points = 0;
          const ordered = ids.map((_, i) => {
            const n = start + i;
            points += n;
            return byNumber.get(n) ?? stars[joker++];
          });
          return { ok: true, ordered, points };
        }
      }
    }
    return { ok: false, err: 'Cal una escala del mateix color o un grup de colors diferents' };
  }

  function validTable(table) {
    return Array.isArray(table) && table.length <= 35 &&
      table.every(set => Array.isArray(set) && set.length <= 13 && set.every(validId));
  }

  function validateTurn(before, after, hand, opened, minOpen) {
    if (!validTable(after)) return { ok: false, err: 'Tauler incorrecte' };
    const previous = before.flat();
    const ids = after.flat();
    const onTable = new Set(ids);
    if (onTable.size !== ids.length || previous.some(id => !onTable.has(id))) {
      return { ok: false, err: 'Cal conservar totes les fitxes de la taula una sola vegada' };
    }
    const available = new Set([...previous, ...hand]);
    if (ids.some(id => !available.has(id))) return { ok: false, err: 'Només pots fer servir les teves fitxes i les de la taula' };
    const played = hand.filter(id => onTable.has(id));
    if (!played.length) return { ok: false, err: 'Cal posar almenys una fitxa de la mà' };
    const combinations = after.map(analyzeSet);
    const invalid = combinations.find(set => !set.ok);
    if (invalid) return invalid;
    if (!opened && minOpen) {
      const existing = new Set(previous);
      const groups = new Set(before.map(set => set.slice().sort().join(',')));
      let points = 0;
      for (const [index, set] of after.entries()) {
        if (!set.some(id => existing.has(id))) points += combinations[index].points;
        else if (!groups.delete(set.slice().sort().join(','))) {
          return { ok: false, err: 'A la primera jugada, fes combinacions només amb fitxes teves' };
        }
      }
      if (points < minOpen) return { ok: false, err: `La primera jugada ha de sumar ${minOpen} punts` };
    }
    return { ok: true, played };
  }

  function botMove(table, hand, opened, minOpen, level = 'normal') {
    let remaining = hand.slice();
    const additions = [];
    while (remaining.length >= 3) {
      let best = null;
      for (let a = 0; a < remaining.length - 2; a++) {
        for (let b = a + 1; b < remaining.length - 1; b++) {
          for (let c = b + 1; c < remaining.length; c++) {
            const result = analyzeSet([remaining[a], remaining[b], remaining[c]]);
            if (result.ok && (!best || result.points > best.points)) best = result;
          }
        }
      }
      if (!best) break;
      additions.push(best.ordered);
      remaining = remaining.filter(id => !best.ordered.includes(id));
      if (level === 'easy') break;
    }
    const board = [...table.map(set => set.slice()), ...additions];
    if (level === 'hard') {
      // Repassa les fitxes: una extensió pot obrir pas a la següent.
      const first = opened || !minOpen ? 0 : table.length;
      let changed;
      do {
        changed = false;
        for (const id of remaining.slice()) {
          for (let i = first; i < board.length; i++) {
            const group = analyzeSet([...board[i], id]);
            if (!group.ok) continue;
            board[i] = group.ordered;
            remaining.splice(remaining.indexOf(id), 1);
            changed = true;
            break;
          }
        }
      } while (changed);
    } else if (level !== 'easy' && (opened || !minOpen)) {
      for (const id of remaining) {
        const index = board.findIndex(set => analyzeSet([...set, id]).ok);
        if (index >= 0) board[index] = analyzeSet([...board[index], id]).ordered;
      }
    }
    return validateTurn(table, board, hand, opened, minOpen).ok ? board : null;
  }

  const handPoints = hand => hand.reduce((sum, id) => sum + (tile(id).j ? 30 : tile(id).n), 0);
  return { COLORS, tile, newDeck, analyzeSet, validateTurn, validTable, botMove, handPoints };
})();
