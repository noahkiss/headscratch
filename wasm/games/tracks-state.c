/* State exporter for Tracks. See wasm/hsjson.h. */
#include "tracks.c"
#include "hsjson.h"

/*
 * Cells are indexed y*w+x. Directions are bits: R=1 U=2 L=4 D=8.
 * square: per cell, 1 track known here, 2 no track here, 4 error,
 *   8 a fixed clue piece (upstream's S_ flags).
 * track: per cell, the directions laid track leaves it by.
 * noTrack: per cell, the directions crossed out.
 * canEdge: per cell, low 4 bits the directions whose track may be
 *   flipped now, high 4 bits (<< 4) those whose cross may be flipped
 *   (upstream's ui_can_flip_edge).
 * canSquare: per cell, 1 if its track mark may be flipped, 2 its cross
 *   (ui_can_flip_square).
 * order: per cell, its place along the finished route (0..255), for the
 *   win animation; 0 off the route.
 * clues: w column counts (top), then h row counts (right).
 * clueErr: per clue, 1 where the count is broken.
 * rowA: the row where the track enters on the left (A).
 * colB: the column where it leaves at the bottom (B).
 * Moves: "T|t|N|n" + "R|U|L|D|S" + "x,y" sets (upper case) or clears
 *   (lower) a track or a cross on an edge or a whole square; joined by ";".
 */
char *hs_export_state(const game_state *s, const char *opts)
{
    int w = s->p.w, h = s->p.h, i, d;
    struct js j;

    js_init(&j);
    js_obj(&j);
    js_int(&j, "w", w);
    js_int(&j, "h", h);
    js_bool(&j, "completed", s->completed);
    js_bool(&j, "usedSolve", s->used_solve);
    js_int(&j, "rowA", s->numbers->row_s);
    js_int(&j, "colB", s->numbers->col_s);
    js_iarr(&j, "clues", s->numbers->numbers, w + h);
    js_iarr(&j, "clueErr", s->num_errors, w + h);

    js_key(&j, "square"); js_arr(&j);
    for (i = 0; i < w*h; i++) js_ival(&j, s->sflags[i] & (S_TRACK|S_NOTRACK|S_ERROR|S_CLUE));
    js_end_arr(&j);
    js_key(&j, "track"); js_arr(&j);
    for (i = 0; i < w*h; i++) js_ival(&j, S_E_DIRS(s, i%w, i/w, E_TRACK));
    js_end_arr(&j);
    js_key(&j, "noTrack"); js_arr(&j);
    for (i = 0; i < w*h; i++) js_ival(&j, S_E_DIRS(s, i%w, i/w, E_NOTRACK));
    js_end_arr(&j);

    js_key(&j, "canEdge"); js_arr(&j);
    for (i = 0; i < w*h; i++) {
        int v = 0;
        for (d = 1; d < 16; d *= 2) {
            if (ui_can_flip_edge(s, i%w, i/w, d, false)) v |= d;
            if (ui_can_flip_edge(s, i%w, i/w, d, true)) v |= d << 4;
        }
        js_ival(&j, v);
    }
    js_end_arr(&j);
    js_key(&j, "canSquare"); js_arr(&j);
    for (i = 0; i < w*h; i++)
        js_ival(&j, (ui_can_flip_square(s, i%w, i/w, false) ? 1 : 0) |
                    (ui_can_flip_square(s, i%w, i/w, true) ? 2 : 0));
    js_end_arr(&j);
    js_key(&j, "order"); js_arr(&j);
    for (i = 0; i < w*h; i++) js_ival(&j, (s->sflags[i] >> S_FLASH_SHIFT) & S_FLASH_MASK);
    js_end_arr(&j);

    js_end_obj(&j);
    return js_done(&j);
}
