/* State exporter for Net. See wasm/hsjson.h. */
#include "net.c"
#include "hsjson.h"

/*
 * tiles: low 4 bits are link directions (R=1 U=2 L=4 D=8), 0x10 locked.
 * barriers: per-tile barrier directions, same bits.
 * active: 1 where the tile connects to the source.
 * loops: per-tile directions that lie on a loop (for error marking).
 * opts: "cx=<x>;cy=<y>" places the source; default is the centre.
 */
char *hs_export_state(const game_state *s, const char *opts)
{
    int w = s->width, h = s->height, i;
    int cx = js_opt_int(opts, "cx", w / 2), cy = js_opt_int(opts, "cy", h / 2);
    unsigned char *active;
    int *loops;
    struct js j;

    if (cx < 0 || cx >= w) cx = w / 2;
    if (cy < 0 || cy >= h) cy = h / 2;
    active = compute_active(s, cx, cy);
    loops = compute_loops_inner(w, h, s->wrapping, s->tiles,
                                s->imm->barriers, true);

    js_init(&j);
    js_obj(&j);
    js_int(&j, "w", w);
    js_int(&j, "h", h);
    js_bool(&j, "wrapping", s->wrapping);
    js_bool(&j, "completed", s->completed);
    js_bool(&j, "usedSolve", s->used_solve);
    js_int(&j, "cx", cx);
    js_int(&j, "cy", cy);
    js_key(&j, "tiles"); js_arr(&j);
    for (i = 0; i < w*h; i++) js_ival(&j, s->tiles[i] & 0x1F);
    js_end_arr(&j);
    js_key(&j, "barriers"); js_arr(&j);
    for (i = 0; i < w*h; i++) js_ival(&j, s->imm->barriers[i] & 0x0F);
    js_end_arr(&j);
    js_key(&j, "active"); js_arr(&j);
    for (i = 0; i < w*h; i++) js_ival(&j, active[i] ? 1 : 0);
    js_end_arr(&j);
    js_key(&j, "loops"); js_arr(&j);
    for (i = 0; i < w*h; i++) js_ival(&j, (loops[i] >> 6) & 0x0F);
    js_end_arr(&j);
    js_int(&j, "lastX", s->last_rotate_x);
    js_int(&j, "lastY", s->last_rotate_y);
    js_int(&j, "lastDir", s->last_rotate_dir);
    js_end_obj(&j);

    sfree(active);
    sfree(loops);
    return js_done(&j);
}
