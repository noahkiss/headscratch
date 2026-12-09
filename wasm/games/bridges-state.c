/* State exporter for Bridges. See wasm/hsjson.h. */
#include "bridges.c"
#include "hsjson.h"

/*
 * islands: [x, y, count, flags, ...] four ints per island, in upstream's
 *   order. flags: 1 marked as finished, 2 warning (upstream's
 *   island_impossible or a closed-off group), 4 has exactly its count.
 * drag: per island, four directions R U L D, three ints each:
 *   [target island index or -1, bridges a drag would set, cross target
 *   island index or -1]. Upstream's update_drag_dst decides all three.
 *   A bridge drag sends "L<x1>,<y1>,<x2>,<y2>,<n>" (n=0 removes them);
 *   a cross drag "N<x1>,<y1>,<x2>,<y2>" (toggles). "M<x>,<y>" toggles an
 *   island's finished mark.
 * lineH, lineV: per cell (y*w+x), bridges across it, or -1 for a cross.
 * cell: per cell, 1 locked by a finished island (horizontal), 2 locked
 *   (vertical), 4 warning, 8 lies between two islands across, 16 between
 *   two islands up and down (for upstream's "show hints").
 * maxb, allowLoops, completed, solved: upstream's values.
 */
char *hs_export_state(const game_state *s, const char *opts)
{
    int w = s->w, h = s->h, i, k, x, y;
    struct js j;
    game_ui ui;
    struct game_drawstate dsv, *ds = &dsv; /* COORD() reads ds->tilesize */
    static const int ddx[4] = { 1, 0, -1, 0 }, ddy[4] = { 0, -1, 0, 1 };

    memset(&ui, 0, sizeof(ui));
    memset(&dsv, 0, sizeof(dsv));
    dsv.tilesize = 16;

    js_init(&j);
    js_obj(&j);
    js_int(&j, "w", w);
    js_int(&j, "h", h);
    js_int(&j, "maxb", s->maxb);
    js_bool(&j, "allowLoops", s->allowloops);
    js_bool(&j, "completed", s->completed);
    js_bool(&j, "solved", s->solved);

    js_key(&j, "islands"); js_arr(&j);
    for (i = 0; i < s->n_islands; i++) {
        struct island *is = &s->islands[i];
        grid_type v = GRID(s, is->x, is->y);
        int f = 0;
        if (v & G_MARK) f |= 1;
        if (island_impossible(is, v & G_MARK) || (v & G_WARN)) f |= 2;
        if (island_countbridges(is) == is->count) f |= 4;
        js_ival(&j, is->x); js_ival(&j, is->y); js_ival(&j, is->count); js_ival(&j, f);
    }
    js_end_arr(&j);

    js_key(&j, "drag"); js_arr(&j);
    for (i = 0; i < s->n_islands; i++) {
        struct island *is = &s->islands[i];
        bool locked = GRID(s, is->x, is->y) & G_MARK;
        for (k = 0; k < 4; k++) {
            int nx = COORD(is->x + ddx[k]) + TILE_SIZE/2;
            int ny = COORD(is->y + ddy[k]) + TILE_SIZE/2;
            int target = -1, n = 0, cross = -1;
            struct island *t;

            ui.dragx_src = is->x; ui.dragy_src = is->y;
            ui.drag_is_noline = false; ui.nlines = 0;
            update_drag_dst(s, &ui, ds, nx, ny);
            if (!locked && ui.dragx_dst >= 0 && ui.dragy_dst >= 0 &&
                (t = INDEX(s, gridi, ui.dragx_dst, ui.dragy_dst)) != NULL) {
                target = t - s->islands;
                n = ui.nlines;
            }
            ui.dragx_src = is->x; ui.dragy_src = is->y;
            ui.drag_is_noline = true;
            update_drag_dst(s, &ui, ds, nx, ny);
            if (!locked && ui.dragx_dst >= 0 && ui.dragy_dst >= 0 &&
                (t = INDEX(s, gridi, ui.dragx_dst, ui.dragy_dst)) != NULL)
                cross = t - s->islands;
            js_ival(&j, target); js_ival(&j, n); js_ival(&j, cross);
        }
    }
    js_end_arr(&j);

    js_key(&j, "lineH"); js_arr(&j);
    for (i = 0; i < w*h; i++) {
        grid_type v = s->grid[i];
        js_ival(&j, (v & G_ISLAND) ? 0 : (v & G_NOLINEH) ? -1 : (v & G_LINEH) ? s->lines[i] : 0);
    }
    js_end_arr(&j);
    js_key(&j, "lineV"); js_arr(&j);
    for (i = 0; i < w*h; i++) {
        grid_type v = s->grid[i];
        js_ival(&j, (v & G_ISLAND) ? 0 : (v & G_NOLINEV) ? -1 : (v & G_LINEV) ? s->lines[i] : 0);
    }
    js_end_arr(&j);
    js_key(&j, "cell"); js_arr(&j);
    for (y = 0; y < h; y++)
        for (x = 0; x < w; x++) {
            grid_type v = GRID(s, x, y);
            int f = 0;
            if (!(v & G_ISLAND)) {
                if (v & G_MARKH) f |= 1;
                if (v & G_MARKV) f |= 2;
                if (v & G_WARN) f |= 4;
                if (between_island(s, x, y, 1, 0)) f |= 8;
                if (between_island(s, x, y, 0, 1)) f |= 16;
            }
            js_ival(&j, f);
        }
    js_end_arr(&j);

    js_end_obj(&j);
    return js_done(&j);
}
