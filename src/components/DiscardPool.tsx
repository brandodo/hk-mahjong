import { useState } from 'react';
import { View, Text, StyleSheet, type LayoutChangeEvent } from 'react-native';
import { type Tile as TileType } from '../engine/tiles';
import Tile from './Tile';

export type PoolEntry = { tile: TileType; seq: number };

type DiscardPoolProps = {
  /** Legacy flat pool (fallback when per-player data is not provided). */
  discards?: TileType[];
  /** Per-seat discards, already rotated for the local player: 0=bottom(you), 1=right, 2=top, 3=left. */
  playerDiscards?: PoolEntry[][];
  /** id of the most recent discard, rendered with a glow so it's never lost. */
  latestTileId?: string | null;
  /** Zone labels indexed by seat (0=you). */
  labels?: string[];
};

// Tiny tile metrics (Tile.tsx `tiny` size) + layout constants, used to compute
// from the measured pool area how many tile rows actually fit — so the pool
// grows to show every discard when there is room, and degrades gracefully
// (trimming oldest tiles from the largest opponent zones first) when there isn't.
const TILE_W = 24;
const TILE_H = 32;
const GAP = 3;
const LABEL_H = 15;      // zone label line incl. its gap
const ZONE_GAP = 6;      // vertical gap between zones
const EMPTY_ZONE_H = 20; // matches zone minHeight (label only, no tiles)
const H_PADDING = 12; // container horizontal padding total
const V_PADDING = 12; // container vertical padding total
const MID_GAP = 8;    // gap between the two side-by-side zones

function rowsFor(count: number, perRow: number): number {
  return count === 0 ? 0 : Math.ceil(count / Math.max(1, perRow));
}

function Zone({
  entries,
  label,
  cap,
  width,
  latestTileId,
}: {
  entries: PoolEntry[];
  label: string;
  cap: number;
  width?: number;
  latestTileId?: string | null;
}) {
  const hidden = Math.max(0, entries.length - cap);
  const visible = hidden > 0 ? entries.slice(hidden) : entries;
  return (
    <View style={[styles.zone, width != null ? { width } : null]}>
      <Text style={styles.zoneLabel}>
        {label}
        {hidden > 0 ? `  +${hidden}` : ''}
      </Text>
      <View style={styles.zoneTiles}>
        {visible.map((entry) => (
          <Tile
            key={entry.tile.id}
            tile={entry.tile}
            faceUp
            size="tiny"
            highlighted={entry.tile.id === latestTileId}
          />
        ))}
      </View>
    </View>
  );
}

export default function DiscardPool({ discards, playerDiscards, latestTileId, labels }: DiscardPoolProps) {
  const [pool, setPool] = useState<{ w: number; h: number } | null>(null);

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (!pool || Math.abs(pool.w - width) > 1 || Math.abs(pool.h - height) > 1) {
      setPool({ w: width, h: height });
    }
  };

  if (!playerDiscards) {
    // Legacy anonymous pooled grid
    return (
      <View style={styles.legacyContainer}>
        <View style={styles.grid}>
          {(discards ?? []).map((tile) => (
            <Tile key={tile.id} tile={tile} faceUp size="small" highlighted={tile.id === latestTileId} />
          ))}
        </View>
      </View>
    );
  }

  const zoneLabels = labels ?? ['You', 'Right', 'Top', 'Left'];
  const get = (i: number) => playerDiscards[i] ?? [];

  // Tiles per row from measured width (sensible defaults before first layout)
  const usableW = (pool?.w ?? 300) - H_PADDING;
  const perRowH = Math.max(1, Math.floor((usableW + GAP) / (TILE_W + GAP)));
  const sideW = (usableW - MID_GAP) / 2;
  const perRowS = Math.max(1, Math.floor((sideW + GAP) / (TILE_W + GAP)));

  // Rows each zone needs to show everything
  let topRows = rowsFor(get(2).length, perRowH);
  let midRows = Math.max(rowsFor(get(3).length, perRowS), rowsFor(get(1).length, perRowS));
  let botRows = rowsFor(get(0).length, perRowH);

  // If the measured height can't fit every row, trim the tallest zone first —
  // ties prefer trimming the sides, then top, and "You" (bottom) only as a
  // last resort, so the player's own discards are never the first to go.
  if (pool) {
    const fixed = 3 * LABEL_H + 2 * ZONE_GAP + V_PADDING;
    const maxTotalRows = Math.max(3, Math.floor((pool.h - fixed + GAP) / (TILE_H + GAP)));
    let guard = 64;
    while (topRows + midRows + botRows > maxTotalRows && guard-- > 0) {
      if (midRows >= topRows && midRows >= botRows && midRows > 1) midRows--;
      else if (topRows >= botRows && topRows > 1) topRows--;
      else if (botRows > 1) botRows--;
      else break;
    }
  }

  // The visible box hugs its content: exactly as tall as the rows it shows
  // (never taller), capped by the measured available space.
  const zoneH = (rows: number) =>
    rows === 0 ? EMPTY_ZONE_H : LABEL_H + rows * (TILE_H + GAP) - GAP;
  const neededH = zoneH(topRows) + zoneH(midRows) + zoneH(botRows) + 2 * ZONE_GAP + V_PADDING + 2;
  const boxHeight = pool ? Math.min(neededH, pool.h) : undefined;

  return (
    <View style={styles.fill} onLayout={onLayout}>
      <View style={[styles.poolBox, boxHeight != null ? { height: boxHeight } : null]}>
        {/* Top opponent */}
        <Zone entries={get(2)} label={zoneLabels[2]} cap={topRows * perRowH} latestTileId={latestTileId} />

        {/* Left + right opponents share the middle band */}
        <View style={styles.middleBand}>
          <Zone entries={get(3)} label={zoneLabels[3]} cap={midRows * perRowS} width={sideW} latestTileId={latestTileId} />
          <Zone entries={get(1)} label={zoneLabels[1]} cap={midRows * perRowS} width={sideW} latestTileId={latestTileId} />
        </View>

        {/* You */}
        <Zone entries={get(0)} label={zoneLabels[0]} cap={botRows * perRowH} latestTileId={latestTileId} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Invisible measurer: fills the available center space so we know the cap.
  fill: {
    flex: 1,
    alignSelf: 'stretch',
    justifyContent: 'center',
  },
  // Visible pool box: hugs its content up to the measured available height.
  poolBox: {
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.12)',
    paddingHorizontal: H_PADDING / 2,
    paddingVertical: V_PADDING / 2,
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  legacyContainer: {
    padding: 6,
    maxWidth: 300,
  },
  // Legacy grid
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 3,
    justifyContent: 'center',
    maxWidth: 280,
  },
  // Attributed zones
  zone: {
    alignItems: 'center',
    gap: 2,
    minHeight: 20,
  },
  zoneLabel: {
    color: 'rgba(212, 175, 55, 0.55)',
    fontSize: 9,
    fontWeight: '600',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    lineHeight: 13,
  },
  zoneTiles: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: GAP,
  },
  middleBand: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: MID_GAP,
  },
});
