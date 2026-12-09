/*
 * hsjson.h: a tiny JSON writer for the per-game state exporters in
 * wasm/games/. Each exporter builds one object and returns js_done().
 *
 *   struct js j; js_init(&j);
 *   js_obj(&j); js_int(&j, "w", w); js_key(&j, "cells"); js_arr(&j);
 *   for (...) js_ival(&j, v);
 *   js_end_arr(&j); js_end_obj(&j);
 *   return js_done(&j);
 *
 * Commas are inserted automatically.
 */
#ifndef HSJSON_H
#define HSJSON_H

#include <stdio.h>
#include <string.h>
#include "puzzles.h"

struct js { char *s; size_t len, size; bool need_comma; };

static void js_raw(struct js *j, const char *t)
{
    size_t n = strlen(t);
    if (j->len + n + 1 > j->size) {
        j->size = (j->len + n + 1) * 2 + 64;
        j->s = sresize(j->s, j->size, char);
    }
    memcpy(j->s + j->len, t, n + 1);
    j->len += n;
}
static void js_init(struct js *j) { j->s = NULL; j->len = j->size = 0; j->need_comma = false; js_raw(j, ""); }
static void js_sep(struct js *j) { if (j->need_comma) js_raw(j, ","); j->need_comma = false; }
static void js_strval(struct js *j, const char *v)
{
    char e[8];
    js_sep(j);
    if (!v) { js_raw(j, "null"); j->need_comma = true; return; }
    js_raw(j, "\"");
    for (; *v; v++) {
        unsigned char c = (unsigned char)*v;
        if (c == '"' || c == '\\') { e[0] = '\\'; e[1] = c; e[2] = 0; js_raw(j, e); }
        else if (c < 0x20) { sprintf(e, "\\u%04x", c); js_raw(j, e); }
        else { e[0] = c; e[1] = 0; js_raw(j, e); }
    }
    js_raw(j, "\"");
    j->need_comma = true;
}
static void js_key(struct js *j, const char *k) { js_strval(j, k); js_raw(j, ":"); j->need_comma = false; }
static void js_obj(struct js *j) { js_sep(j); js_raw(j, "{"); }
static void js_end_obj(struct js *j) { js_raw(j, "}"); j->need_comma = true; }
static void js_arr(struct js *j) { js_sep(j); js_raw(j, "["); }
static void js_end_arr(struct js *j) { js_raw(j, "]"); j->need_comma = true; }
static void js_ival(struct js *j, long v) { char b[32]; js_sep(j); sprintf(b, "%ld", v); js_raw(j, b); j->need_comma = true; }
static void js_fval(struct js *j, double v) { char b[48]; js_sep(j); sprintf(b, "%.6g", v); js_raw(j, b); j->need_comma = true; }
static void js_bval(struct js *j, bool v) { js_sep(j); js_raw(j, v ? "true" : "false"); j->need_comma = true; }
static void js_int(struct js *j, const char *k, long v) { js_key(j, k); js_ival(j, v); }
static void js_num(struct js *j, const char *k, double v) { js_key(j, k); js_fval(j, v); }
static void js_bool(struct js *j, const char *k, bool v) { js_key(j, k); js_bval(j, v); }
static void js_str(struct js *j, const char *k, const char *v) { js_key(j, k); js_strval(j, v); }
/* An int array from any integer-typed buffer. */
#define js_iarr(j, k, a, n) do { int js_i_; js_key((j), (k)); js_arr(j); \
    for (js_i_ = 0; js_i_ < (int)(n); js_i_++) js_ival((j), (long)(a)[js_i_]); \
    js_end_arr(j); } while (0)
static char *js_done(struct js *j) { return j->s; }

/* Read "key=value" ints from an exporter's opts string ("cx=2;cy=3"). */
static int js_opt_int(const char *opts, const char *key, int dflt)
{
    size_t kl = strlen(key);
    const char *p = opts;
    while (p && *p) {
        if (!strncmp(p, key, kl) && p[kl] == '=') return atoi(p + kl + 1);
        p = strchr(p, ';');
        if (p) p++;
    }
    return dflt;
}

#endif
