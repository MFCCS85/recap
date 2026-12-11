import fs from "node:fs";

const RAW = `
Jeff Buckley - Lover, You Should've Come Over
Hotel Ugly - Shut up My Moms Calling (Sped up)
Milton Nascimento - Quem Sabe Isso Quer Dizer Amor
Lamp - HIROGARU-NAMIDA
Desejo De Menina - Pra Sempre em Meu Viver
Desejo De Menina - Costumes e Sou Seu Amor
Selvagens à Procura de Lei - Despedida
Lady Zu,Alma Negra - Junto a Mim
Raphaela Santos - Deixa Eu Te Superar
Current Joys - Kids
Current Joys - Blondie
Hotel Ugly - Shut up My Moms Calling
Cigarettes After Sex - Apocalypse
TV Girl - Lovers Rock
Ivete Sangalo - Deixo - Ao Vivo
Skank - Dois Rios
the pillows - Please Mr. Lostman
Current Joys - Symphonia IX
Bad Bunny - NUEVAYoL
Desejo De Menina - Amor de Corpo e Alma
SZA - Kill Bill
NATTAN - Não Me Esqueceu Né?
Wesley Safadão,Zé Vaqueiro - Quatro Semanas de Amor / Não Me Julgue / Do Meu Jeito - Ao Vivo
Lana Del Rey - Mariners Apartment Complex
Desejo De Menina - Esperando Você
Vitinho Imperador - Eu Me Apaixonei
Lana Del Rey - Cinnamon Girl
NATTAN - Pelado
Rita Lee - Menino Bonito
NATTAN,Léo Foguete - Última Noite
She & Him - I Thought I Saw Your Face Today
Sony no Beat,Felupe,Mc Danny - Parecia Tempestade
Estelle,Kanye West - American Boy
Bad Bunny - BAILE INoLVIDABLE
Wesley Safadão,Brasas do Forró - Perguntas Sem Respostas / Irreverência / Todo Tempo É Pouco pra Te Amar - Ao Vivo
The Strokes - The Adults Are Talking
The Drums - How It Ended
Sérgio Sampaio - Eu Quero É Botar Meu Bloco Na Rua
Desejo De Menina - Quem Mandou Você Me Amar
Mac DeMarco - Heart To Heart
Bad Bunny - LO QUE LE PASÓ A HAWAii
Kanye West,PARTYNEXTDOOR - Ghost Town
Secos & Molhados - Fala
Jorge Vercillo,Djavan - Final Feliz
Wesley Safadão,Natanzinho Lima - Mentira Estampada
Amy Winehouse - Love Is A Losing Game
César le Groupe Temoignage - Hasta siempre comandante Che Guevara
Los Hermanos - Quem Sabe
The Cure - Boys Don't Cry
Felipe Amorim,NATTAN - Maria Vaqueiro
Wesley Safadão - Seis Cordas / Baião de Dois / Cavalo Lampião - Ao Vivo
Current Joys - A Different Age
Slumbers - Stay Hidden
Bandinha EJC Monteiro - Aprendiz
Titãs - Os Cegos do Castelo - Ao Vivo
Arctic Monkeys - 505
Selvagens à Procura de Lei - Enquanto Eu Passar Na Sua Rua
NATTAN - Morena
Engenheiros Do Hawaii - Toda Forma De Poder
Olivia Newton-John - Hopelessly Devoted To You - From “Grease”
Wesley Safadão,Zé Neto & Cristiano - Despedida - Ao Vivo
late night drive home - Stress Relief
Maria Bethânia - Cheiro De Amor
Djavan - Meu Bem Querer
Legião Urbana - Vinte E Nove
Geraldo Azevedo - Dona da Minha Cabeça
Chico Chico - Menino Bonito - Ao Vivo
Joy Division - Disorder - 2007 Remaster
Wesley Safadão,Xand Avião - O Rei das Vaquejadas / Não Sou Vaqueiro / É o Boi, o Cavalo e o Vaqueiro / Cavaleiro Alado - Ao Vivo
Lana Del Rey - Sad Girl
Audioslave - Like a Stone
Selvagens à Procura de Lei - Adeus é Tudo Que Eu Preciso Ouvir de Você
Lana Del Rey - Salvatore
Lana Del Rey - Happiness is a butterfly
Nana Caymmi - Resposta Ao Tempo
Roberto Carlos - Proposta - Versão Remasterizada
Lana Del Rey - The Blackest Day
Lulu Santos - Certas coisas
João Gomes,Vitor Fernandes - Se For Amor
Rita Lee,Roberto De Carvalho - Doce Vampiro
Mac DeMarco - Chamber Of Reflection
Cage The Elephant - Trouble
Cavalo De Pau - Nosso Caso de Amor
Desejo De Menina - Diga Sim pra Mim
Wesley Safadão,Xand Avião - Sede de Te Amar / Timidez - Ao Vivo
Skank - Resposta
Conde do Forró - Destruiu Nosso Amor
Men At Work - Overkill
Los Hermanos - A Flor
Filho do Piseiro,Claudio Ney & Juliana - Meu Pai Paga Minha Faculdade / Mexe Essa Sanfona / Eu Vou Pra Vaquejada / Vuco Vuco / Rei Do Baralho / Sala De Reboco
Roar - I Can't Handle Change
NATTAN - Com Você ou Sem
Mac DeMarco - For the First Time
Nana Caymmi,Erasmo Carlos - Não Se Esqueça De Mim
Desejo De Menina - Dentro de Mim
Raul Seixas - Ouro De Tolo
Radiohead - No Surprises
Roberto Carlos - De Tanto Amor - Versão Remasterizada
Cage The Elephant - Cigarette Daydreams
The Beatles - And I Love Her - Remastered 2009
`.trim();

const ALBUM_HINTS = {
  "Jeff Buckley": "Grace",
  "Hotel Ugly": "Shut up My Moms Calling",
  "Milton Nascimento": "Pietà",
  "Lamp": "For Lovers",
  "Selvagens à Procura de Lei": "Selvagens à Procura de Lei",
};

function classifyCluster(artist) {
  const a = artist.toLowerCase();
  if (/desejo de menina|nattan|safadão|raphaela|vitinho|felipe amorim|joão gomes|cavalo de pau|conde do forró|filho do piseiro|sony no beat/.test(a)) {
    return "Forró & Piseiro";
  }
  if (/milton|rita lee|sérgio sampaio|secos|vercillo|djavan|bethânia|geraldo azevedo|chico chico|nana caymmi|roberto carlos|lulu santos|raul seixas|ivete|lady zu|bandinha/.test(a)) {
    return "MPB & Clássicos";
  }
  if (/selvagens|skank|los hermanos|titãs|engenheiros|legião urbana/.test(a)) {
    return "Rock Brasileiro";
  }
  if (/lana del rey|cigarettes after sex|tv girl|slumbers|she & him/.test(a)) {
    return "Dream Pop & Romance";
  }
  if (/current joys|hotel ugly|mac demarco|strokes|drums|arctic monkeys|late night drive home|cage the elephant|roar|radiohead/.test(a)) {
    return "Indie & Bedroom";
  }
  if (/lamp|pillows/.test(a)) {
    return "Japan / Shibuya-kei";
  }
  if (/bad bunny|sza|estelle|kanye|amy winehouse|césar/.test(a)) {
    return "Latin, Soul & R&B";
  }
  return "Classic & Alt Rock";
}

const lines = RAW.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
if (lines.length !== 100) {
  throw new Error(`Expected 100 songs, got ${lines.length}`);
}

const songs = lines.map((line, i) => {
  const rank = i + 1;
  const sep = line.indexOf(" - ");
  const artist = line.slice(0, sep).trim();
  const title = line.slice(sep + 3).trim();
  // Smooth Zipf-like rank-weight curve matching the 9-column wall proportions (64 down to 14)
  const scrobbles = Math.round(14 + 50 * Math.pow(1 - i / 99, 1.55));
  const album = ALBUM_HINTS[artist] || null;
  return {
    rank,
    title,
    artist,
    album,
    scrobbles,
    cluster: classifyCluster(artist),
    language: /MPB|Forró|Rock Brasileiro/.test(classifyCluster(artist)) ? "pt" : artist === "Lamp" ? "ja" : "en",
  };
});

const data = {
  meta: {
    user: "Ana",
    mode: "ana",
    title: "Ana's 2026 Recap",
    monthly_scrobbles_approx: {
      months: [
        { month: "2026-01", scrobbles: 680 },
        { month: "2026-02", scrobbles: 740 },
        { month: "2026-03", scrobbles: 820 },
        { month: "2026-04", scrobbles: 960 },
        { month: "2026-05", scrobbles: 890 },
        { month: "2026-06", scrobbles: 1120 },
        { month: "2026-07", scrobbles: 980 },
        { month: "2026-08", scrobbles: 910 },
        { month: "2026-09", scrobbles: 1050 },
        { month: "2026-10", scrobbles: 870 },
        { month: "2026-11", scrobbles: 940 },
        { month: "2026-12", scrobbles: 790 },
      ],
    },
  },
  songs,
};

fs.writeFileSync("data/songs_ana.json", JSON.stringify(data, null, 2));
fs.writeFileSync("data/songs_ana.js", `window.RECAP_DATA_ANA = ${JSON.stringify(data)};\n`);
console.log(`Wrote data/songs_ana.json & data/songs_ana.js (${songs.length} songs, ${new Set(songs.map((s) => s.cluster)).size} clusters)`);
