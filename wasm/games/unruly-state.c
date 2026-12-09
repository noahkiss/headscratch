/* State exporter for Unruly. See wasm/hsjson.h. */
#include "unruly.c"
#include "hsjson.h"

/*
 * tiles: per cell, the bits upstream's game_redraw draws from (no cursor
 *   or flash):
 *   0x80 black (upstream's "1"), 0x100 white (upstream's "0"),
 *   0x1000 a given square that cannot change;
 *   errors: 0x1 / 0x2 part of three in a row running right / left of
 *   this square (0x3 in the middle), 0x4 / 0x8 the same downwards /
 *   upwards, 0x10 too many of this colour in its row or column,
 *   0x20 / 0x40 this row / column matches another (unique rows only).
 * unique: the puzzle forbids two identical rows or columns.
 */
char *hs_export_state(const game_state *s, const char *opts)
{
    int w2 = s->w2, h2 = s->h2, n = w2 * h2, x, y, i;
    int *tiles = snewn(n, int);
    bool *rowfs = snewn(2 * (w2 + h2), bool);
    struct js j;

    for (i = 0; i < n; i++) tiles[i] = 0;
    unruly_validate_all_rows(s, tiles);
    for (i = 0; i < 2 * (w2 + h2); i++) rowfs[i] = false;
    unruly_validate_counts(s, NULL, rowfs);
    for (y = 0; y < h2; y++)
        for (x = 0; x < w2; x++) {
            i = y * w2 + x;
            if (s->grid[i] == N_ONE) {
                tiles[i] |= FF_ONE;
                if (rowfs[y] || rowfs[2*h2 + x]) tiles[i] |= FE_COUNT;
            } else if (s->grid[i] == N_ZERO) {
                tiles[i] |= FF_ZERO;
                if (rowfs[h2 + y] || rowfs[2*h2 + w2 + x]) tiles[i] |= FE_COUNT;
            }
            if (s->common->immutable[i]) tiles[i] |= FF_IMMUTABLE;
        }

    js_init(&j);
    js_obj(&j);
    js_int(&j, "w", w2);
    js_int(&j, "h", h2);
    js_bool(&j, "unique", s->unique);
    js_bool(&j, "completed", s->completed);
    js_bool(&j, "cheated", s->cheated);
    js_iarr(&j, "tiles", tiles, n);
    js_end_obj(&j);
    sfree(tiles);
    sfree(rowfs);
    return js_done(&j);
}
