// Album world registry (default / "ReallyBigTowers" mode).
// One bespoke full-screen world per album in the Top 100. Multiple ranks of the
// same album share one world module; the world adapts to `track`/`song` at mount.
//
// Overrides for Modo Ana live in src/app.js (ALBUM_WORLDS_ANA) and are untouched.

export const ALBUM_WORLDS = {
  // ---- already-shipped flagship worlds -----------------------------------
  1: "./stages/view_power_of_failing.js",
  2: "./stages/view_power_of_failing.js",
  8: "./stages/view_power_of_failing.js",
  9: "./stages/view_power_of_failing.js",
  13: "./stages/view_power_of_failing.js",
  19: "./stages/view_power_of_failing.js",
  28: "./stages/view_power_of_failing.js",
  42: "./stages/view_power_of_failing.js",
  54: "./stages/view_power_of_failing.js",
  55: "./stages/view_power_of_failing.js",
  97: "./stages/view_mineral_endser.js", // Endserenading ("GJS")

  3: "./stages/view_ninatahec.js",
  12: "./stages/view_ninatahec.js",
  38: "./stages/view_ninatahec.js",
  46: "./stages/view_ninatahec.js",
  77: "./stages/view_ninatahec.js",

  4: "./stages/view_america_mistake.js",
  5: "./stages/view_america_mistake.js",
  10: "./stages/view_america_mistake.js",
  15: "./stages/view_america_mistake.js",
  25: "./stages/view_america_mistake.js",
  29: "./stages/view_america_mistake.js",
  61: "./stages/view_america_mistake.js",

  6: "./stages/view_pernadas.js",
  51: "./stages/view_pernadas.js",

  7: "./stages/view_bedroque.js",

  11: "./stages/view_iceman.js",
  16: "./stages/view_iceman.js",
  53: "./stages/view_iceman.js",
  63: "./stages/view_iceman.js",
  93: "./stages/view_iceman.js",

  14: "./stages/view_moleque.js",
  36: "./stages/view_moleque.js",
  56: "./stages/view_moleque.js",
  65: "./stages/view_moleque_final.js", // Final Feliz — separate record

  22: "./stages/view_trha.js",
  23: "./stages/view_trha_tahaccet.js",
  34: "./stages/view_trha_tahaccet.js",
  60: "./stages/view_trha_tahaccet.js",
  69: "./stages/view_trha_tahaccet.js",
  70: "./stages/view_trha_tahaccet.js",
  81: "./stages/view_trha_tahaccet.js",

  68: "./stages/view_selvagens.js",
  100: "./stages/view_selvagens.js",

  // ---- 2026 round: reworked visualizers ----------------------------------
  18: "./stages/view_cultura.js", // Palavra Cantada — sequential 3D curiosities
  20: "./stages/view_black_parade.js", // My Chemical Romance
  26: "./stages/view_black_parade.js",
  40: "./stages/view_black_parade.js",
  43: "./stages/view_black_parade.js",
  88: "./stages/view_black_parade.js",

  // ---- 2026 round: new album worlds --------------------------------------
  27: "./stages/view_kauffman.js",
  30: "./stages/view_kauffman.js",
  52: "./stages/view_kauffman.js",
  62: "./stages/view_kauffman.js",
  85: "./stages/view_kauffman.js",

  17: "./stages/view_life.js",
  87: "./stages/view_life.js",

  39: "./stages/view_gustavo_pena.js",
  95: "./stages/view_gustavo_pena.js",

  32: "./stages/view_lhasa.js",
  33: "./stages/view_lhasa.js",

  50: "./stages/view_zach_bryan.js",
  72: "./stages/view_zach_bryan.js",

  44: "./stages/view_brand_new.js",
  91: "./stages/view_brand_new.js",

  64: "./stages/view_kanye.js",
  75: "./stages/view_kanye.js",

  78: "./stages/view_pedro_sampaio.js",
  98: "./stages/view_pedro_sampaio.js",

  67: "./stages/view_sadness.js",
  79: "./stages/view_sadness.js",

  89: "./stages/view_pillows.js",
  71: "./stages/view_uverworld.js",

  47: "./stages/view_novos_baianos.js",
  57: "./stages/view_novos_baianos.js",

  21: "./stages/view_airam.js",
  24: "./stages/view_yonlu.js",
  76: "./stages/view_marcinho.js",
  90: "./stages/view_bicho_de_pe.js",
  82: "./stages/view_bandinha.js",
  59: "./stages/view_sa_rodrix.js",

  35: "./stages/view_illit.js",
  92: "./stages/view_doopees.js",
  99: "./stages/view_pinponpanpon.js",
  41: "./stages/view_azumi.js",

  31: "./stages/view_la_la_land.js",
  58: "./stages/view_la_la_land.js",
  48: "./stages/view_chicago.js",
  84: "./stages/view_chicago.js",
  96: "./stages/view_stauber.js",

  49: "./stages/view_bookclub.js",
  45: "./stages/view_marina.js",
  73: "./stages/view_ariel_pink.js",
  74: "./stages/view_iris.js",
  80: "./stages/view_tigran.js",
  83: "./stages/view_belle_sebastian.js",
  86: "./stages/view_girls.js",
  94: "./stages/view_elliott.js",
};
