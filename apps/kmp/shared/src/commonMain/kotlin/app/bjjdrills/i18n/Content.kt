package app.bjjdrills.i18n

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue

/*
 * Translations of the curriculum: technique names and notes, programs, the demo gym's classes,
 * and the drill titles and captions. Keyed by the English text, so anything without a
 * translation (a coach's own class name, content added on a server) shows in English.
 *
 * I18nTest checks every piece of built-in English content has an entry in every language.
 */

/** This text in the current language, or as it is when there is no translation. */
fun String.localized(): String =
    ServerContent.tables[I18n.language]?.get(this) ?: CONTENT[I18n.language]?.get(this) ?: this

/**
 * Translations downloaded from the server, which the admin site edits. They win over the
 * built-in ones, so a correction made there reaches phones without a new release.
 */
object ServerContent {
    var tables by mutableStateOf<Map<Language, Map<String, String>>>(emptyMap())
}

internal val CONTENT: Map<Language, Map<String, String>> by lazy {
    mapOf(
        Language.PORTUGUESE to contentPt(),
        Language.SPANISH to contentEs(),
        Language.RUSSIAN to contentRu(),
        Language.HEBREW to contentHe(),
    )
}


private fun contentPt(): Map<String, String> = mapOf(
    "Armbar from Closed Guard" to
        "Chave de braço da guarda fechada",
    "Closed Guard" to
        "Guarda fechada",
    "The first submission most people learn, and still one of the most reliable from guard." to
        "A primeira finalização que a maioria aprende, e ainda uma das mais confiáveis da guarda.",
    "Break posture before you climb: a tall opponent pulls the arm out" to
        "Quebre a postura antes de subir: um oponente em pé puxa o braço",
    "Angle off by putting your foot on the hip" to
        "Saia no ângulo colocando o pé no quadril",
    "Pinch your knees and lift your hips, thumb pointing up" to
        "Feche os joelhos e levante o quadril, com o polegar dele para cima",
    "Crossing the feet too early and letting them stack you" to
        "Cruzar os pés cedo demais e deixar ele te empilhar",
    "Pulling the arm across your chest instead of lifting the hips" to
        "Puxar o braço pelo peito em vez de levantar o quadril",
    "Triangle Choke from Closed Guard" to
        "Triângulo da guarda fechada",
    "When they pull the arm out of your armbar, the triangle is waiting." to
        "Quando ele tira o braço da chave de braço, o triângulo está esperando.",
    "One arm in, one arm out" to
        "Um braço dentro, um braço fora",
    "Cut the angle so your leg crosses the back of the neck" to
        "Corte o ângulo para a sua perna cruzar atrás do pescoço",
    "Pull the head down before you squeeze" to
        "Puxe a cabeça para baixo antes de apertar",
    "Locking it straight on, with no angle" to
        "Fechar o triângulo de frente, sem ângulo",
    "Leaving the trapped arm free to posture out" to
        "Deixar o braço preso livre para ele postar e sair",
    "Scissor Sweep" to
        "Raspagem tesoura",
    "A gi sweep that teaches you to off-balance before you kick." to
        "Uma raspagem de kimono que ensina a desequilibrar antes de chutar.",
    "Grip the collar and the same-side sleeve" to
        "Pegue a gola e a manga do mesmo lado",
    "Shin across the belly, knee at their chest" to
        "Canela atravessada na barriga, joelho no peito dele",
    "Pull them onto the shin, then chop the far leg" to
        "Puxe ele para cima da canela e corte a perna de trás",
    "Kicking before they are off-balance" to
        "Chutar antes de ele estar desequilibrado",
    "Lying flat instead of on your side" to
        "Ficar deitado de costas em vez de de lado",
    "Hip Bump Sweep" to
        "Raspagem de quadril",
    "Sit up into them when they posture, and roll into mount." to
        "Sente nele quando ele levantar a postura e role para a montada.",
    "Sit up as they post their hands" to
        "Sente quando ele apoiar as mãos",
    "Post on one hand and lift the hips into their shoulder" to
        "Apoie numa mão e suba o quadril no ombro dele",
    "Overhook the arm so they cannot base" to
        "Prenda o braço por cima para ele não conseguir se apoiar",
    "Sitting up halfway and getting flattened" to
        "Sentar só pela metade e ser achatado",
    "Bumping without trapping the arm" to
        "Empurrar com o quadril sem prender o braço",
    "Knee Cut Pass" to
        "Passagem joelho na coxa",
    "Half Guard" to
        "Meia-guarda",
    "The highest-percentage pass in modern competition, gi or no-gi." to
        "A passagem mais eficiente das competições de hoje, com ou sem kimono.",
    "Kill the underhook battle first" to
        "Ganhe a briga do underhook primeiro",
    "Shoulder pressure into the jaw line" to
        "Pressão do ombro na linha da mandíbula",
    "Slice slowly; do not jump to the far side" to
        "Corte devagar; não pule para o outro lado",
    "Cutting without controlling the far arm" to
        "Cortar sem controlar o braço de longe",
    "Letting them get the underhook and come up" to
        "Deixar ele pegar o underhook e levantar",
    "Toreando Pass" to
        "Passagem toreando",
    "Open Guard" to
        "Guarda aberta",
    "Push the legs to one side and run around them." to
        "Empurre as pernas para um lado e corra em volta delas.",
    "Grip the pants at the knees" to
        "Pegue a calça na altura dos joelhos",
    "Throw the legs to the mat, then step wide" to
        "Jogue as pernas no chão e dê um passo largo",
    "Land chest to chest before they turn in" to
        "Chegue peito com peito antes de ele virar para dentro",
    "Standing too upright and getting pulled into guard" to
        "Ficar em pé demais e ser puxado para a guarda",
    "Back Escape: Shoulder Walk" to
        "Saída das costas: andando com os ombros",
    "Back Control" to
        "Pegada nas costas",
    "Get your shoulders to the mat on the side of the bottom hook." to
        "Leve os ombros ao chão do lado do gancho de baixo.",
    "Two-on-one the choking hand first" to
        "Primeiro controle a mão do estrangulamento com as duas mãos",
    "Walk your shoulders toward the bottom hook" to
        "Ande com os ombros na direção do gancho de baixo",
    "Clear the top leg and turn in" to
        "Tire a perna de cima e vire para dentro",
    "Turning to the wrong side" to
        "Virar para o lado errado",
    "Defending the choke with one hand" to
        "Defender o estrangulamento com uma mão só",
    "Elbow-Knee Escape from Mount" to
        "Saída da montada cotovelo-joelho",
    "Mount" to
        "Montada",
    "Make space with frames, then shrimp your knee back inside." to
        "Crie espaço com os braços e faça a fuga de quadril para pôr o joelho de volta.",
    "Frame on the hip, not the chest" to
        "Apoie no quadril, não no peito",
    "Turn on your side and shrimp" to
        "Vire de lado e faça a fuga de quadril",
    "Recover half guard, then full guard" to
        "Recupere a meia-guarda e depois a guarda fechada",
    "Pushing with straight arms" to
        "Empurrar com os braços esticados",
    "Staying flat on your back" to
        "Ficar de costas, chapado no chão",
    "Upa: Trap and Roll" to
        "Upa: prender e rolar",
    "The first escape from mount: trap one side, bridge, and roll them over it." to
        "A primeira saída da montada: prenda um lado, faça a ponte e role ele por cima.",
    "Trap the wrist and the foot on the same side" to
        "Prenda o punho e o pé do mesmo lado",
    "Bridge over your shoulder, toward their head" to
        "Faça a ponte por cima do ombro, na direção da cabeça dele",
    "Land inside their closed guard" to
        "Caia dentro da guarda fechada dele",
    "Trapping the arm but not the foot, so they post and stay on top" to
        "Prender o braço mas não o pé, e ele se apoia e continua por cima",
    "Americana from Mount" to
        "Americana da montada",
    "A shoulder lock for when they push on your chest from bottom mount." to
        "Uma chave de ombro para quando ele empurra o seu peito por baixo da montada.",
    "Pin the wrist beside their head, palm up" to
        "Prenda o punho ao lado da cabeça, palma para cima",
    "Figure-four under their upper arm" to
        "Figura quatro por baixo do braço dele",
    "Paint the hand down toward the hip, then lift the elbow" to
        "Arraste a mão em direção ao quadril e depois levante o cotovelo",
    "Letting the back of their hand leave the mat" to
        "Deixar as costas da mão dele saírem do chão",
    "Rear Naked Choke" to
        "Mata-leão",
    "The highest-percentage finish in grappling." to
        "A finalização mais eficiente do grappling.",
    "Choking arm deep, elbow under the chin" to
        "Braço do estrangulamento fundo, cotovelo embaixo do queixo",
    "Hand to bicep, other hand behind the head" to
        "Mão no bíceps, a outra mão atrás da cabeça",
    "Expand the chest; do not just squeeze the arms" to
        "Expanda o peito; não aperte só os braços",
    "Choking the jaw" to
        "Estrangular a mandíbula",
    "Losing the hooks while you set it up" to
        "Perder os ganchos enquanto arma o golpe",
    "Heel Hook from Ashi Garami" to
        "Heel hook do ashi garami",
    "Ashi Garami" to
        "Ashi garami",
    "Control the knee line first; the finish is the easy part." to
        "Controle a linha do joelho primeiro; finalizar é a parte fácil.",
    "Hide the heel in the crook of your elbow" to
        "Esconda o calcanhar na dobra do cotovelo",
    "Pinch the knees to control the hip" to
        "Feche os joelhos para controlar o quadril",
    "Rotate your torso, not your arms, and do it slowly" to
        "Gire o tronco, não os braços, e faça devagar",
    "Cranking before the knee line is controlled" to
        "Torcer antes de controlar a linha do joelho",
    "Finishing fast in training" to
        "Finalizar rápido no treino",
    "Double Leg Takedown" to
        "Double leg (queda de duas pernas)",
    "Standing" to
        "Em pé",
    "Change levels, penetrate, and drive through." to
        "Baixe o nível, entre e atravesse.",
    "Level change before the shot" to
        "Baixe o nível antes de entrar",
    "Head on the outside, ear to the ribs" to
        "Cabeça do lado de fora, orelha nas costelas",
    "Drive at an angle, not straight back" to
        "Empurre em diagonal, não para trás em linha reta",
    "Reaching from too far away" to
        "Entrar de longe demais",
    "Head down and in, where the guillotine is" to
        "Cabeça baixa e para dentro, onde está a guilhotina",
    "Berimbolo" to
        "Berimbolo",
    "De La Riva Guard" to
        "Guarda De La Riva",
    "Invert under them from De La Riva and come up on the back." to
        "Inverta por baixo a partir da De La Riva e suba nas costas.",
    "Belt grip before you invert" to
        "Pegue a faixa antes de inverter",
    "Kick the DLR hook to off-balance" to
        "Chute o gancho de De La Riva para desequilibrar",
    "Follow the hips, not the shoulders" to
        "Siga o quadril, não os ombros",
    "Inverting with no grip" to
        "Inverter sem pegada",
    "Letting them square up while you spin" to
        "Deixar ele se ajeitar de frente enquanto você gira",
    "Kimura from Side Control" to
        "Kimura do cem-quilos",
    "Side Control" to
        "Cem-quilos",
    "Isolate the far arm when they frame on your neck." to
        "Isole o braço de longe quando ele apoia no seu pescoço.",
    "Figure-four grip with the wrist above the elbow" to
        "Figura quatro com o punho acima do cotovelo",
    "Step over the head to trap the shoulder" to
        "Passe a perna por cima da cabeça para prender o ombro",
    "Rotate toward their head" to
        "Gire em direção à cabeça dele",
    "Bending the arm toward the feet" to
        "Dobrar o braço em direção aos pés",
    "Leaving their elbow off the mat" to
        "Deixar o cotovelo dele fora do chão",
    "Single Leg X Entry" to
        "Entrada de single leg X",
    "Get under their base and enter the legs." to
        "Passe por baixo da base dele e entre nas pernas.",
    "Elevate the leg before you enter" to
        "Eleve a perna antes de entrar",
    "Outside foot on the hip, inside foot behind the knee" to
        "Pé de fora no quadril, pé de dentro atrás do joelho",
    "Hug the leg to your chest" to
        "Abrace a perna junto ao peito",
    "Entering from too far away" to
        "Entrar de longe demais",
    "Letting them step over" to
        "Deixar ele passar a perna por cima",
    "First Month on the Mat" to
        "Primeiro mês no tatame",
    "Survive, then score" to
        "Sobreviva, depois pontue",
    "The four things a new white belt needs in their first month: how to get out from under someone, and two ways to get on top." to
        "As quatro coisas que um faixa branca precisa no primeiro mês: como sair de baixo de alguém e duas formas de ficar por cima.",
    "Survive" to
        "Sobreviver",
    "Get out from bad spots without panicking." to
        "Sair de posições ruins sem entrar em pânico.",
    "Elbow-knee escape" to
        "Saída cotovelo-joelho",
    "Frame, turn, shrimp. Twenty a side, slowly." to
        "Apoie, vire, fuga de quadril. Vinte de cada lado, devagar.",
    "Shrimping drill" to
        "Drill de fuga de quadril",
    "Up and down the mat. Hips back, not up." to
        "De um lado ao outro do tatame. Quadril para trás, não para cima.",
    "Score" to
        "Pontuar",
    "Two ways to end up on top." to
        "Duas formas de terminar por cima.",
    "Double leg takedown" to
        "Queda double leg",
    "Level change first. Partner gives light resistance." to
        "Baixe o nível primeiro. O parceiro dá uma resistência leve.",
    "Scissor sweep" to
        "Raspagem tesoura",
    "Off-balance, then chop. Alternate sides." to
        "Desequilibre e depois corte. Alterne os lados.",
    "Closed Guard Fundamentals" to
        "Fundamentos da guarda fechada",
    "The three attacks every white belt needs" to
        "Os três ataques que todo faixa branca precisa",
    "Posture control, then the armbar, triangle and sweep trio that shares one setup. Drill these until they are reflexes." to
        "Controle de postura, e depois o trio de chave de braço, triângulo e raspagem que parte da mesma montagem. Treine até virar reflexo.",
    "Controlling the posture" to
        "Controlando a postura",
    "Nothing works until they cannot sit up." to
        "Nada funciona enquanto ele conseguir sentar.",
    "Breaking the posture" to
        "Quebrando a postura",
    "Heels down, knees pinched. Break the posture before you touch a grip." to
        "Calcanhares para baixo, joelhos fechados. Quebre a postura antes de pegar qualquer pegada.",
    "Grip fighting from closed guard" to
        "Briga de pegada na guarda fechada",
    "Strip their grips, then take your own: collar and sleeve." to
        "Tire as pegadas dele e depois pegue as suas: gola e manga.",
    "The attack trio" to
        "O trio de ataques",
    "One setup, three finishes." to
        "Uma montagem, três finalizações.",
    "Armbar" to
        "Chave de braço",
    "Foot on the hip to angle off. Ten a side." to
        "Pé no quadril para sair no ângulo. Dez de cada lado.",
    "Triangle" to
        "Triângulo",
    "From the failed armbar: they pull the arm, you shoot the leg." to
        "Da chave de braço que falhou: ele puxa o braço, você joga a perna.",
    "Hip bump sweep" to
        "Raspagem de quadril",
    "When they posture up, sit up into them." to
        "Quando ele levanta a postura, sente nele.",
    "Leg Lock System" to
        "Sistema de chaves de perna",
    "Entries, control, and safe finishes" to
        "Entradas, controle e finalizações seguras",
    "A no-gi leg lock game built around control of the knee line. For experienced grapplers." to
        "Um jogo de chaves de perna sem kimono, construído em torno do controle da linha do joelho. Para lutadores experientes.",
    "Entries" to
        "Entradas",
    "Get to the legs." to
        "Chegar nas pernas.",
    "Single leg X entry" to
        "Entrada de single leg X",
    "Elevate first." to
        "Eleve primeiro.",
    "Ashi garami control" to
        "Controle do ashi garami",
    "Hold the position through their escapes." to
        "Segure a posição durante as tentativas de saída dele.",
    "Finishing" to
        "Finalização",
    "Slowly, always." to
        "Devagar, sempre.",
    "Heel hook mechanics" to
        "Mecânica do heel hook",
    "Tap early, finish slowly." to
        "Bata cedo, finalize devagar.",
    "Dawn fundamentals" to
        "Fundamentos da madrugada",
    "Competition no-gi" to
        "No-gi de competição",
    "Evening gi class" to
        "Aula de kimono da noite",
    "Saturday open mat" to
        "Open mat de sábado",
    "Sunday open mat" to
        "Open mat de domingo",
    "Twenty a side before every class this week." to
        "Vinte de cada lado antes de cada aula desta semana.",
    "Work through this before the beginners' class." to
        "Faça isto antes da aula de iniciantes.",
    "You on your back with your legs locked around their waist. Break their posture before you attack." to
        "Você de costas com as pernas fechadas na cintura dele. Quebre a postura antes de atacar.",
    "Sitting on their hips, knees tight to their ribs. Ride the bridge; keep your weight low." to
        "Sentado no quadril dele, joelhos colados nas costelas. Acompanhe a ponte; mantenha o peso baixo.",
    "Chest to chest across them, knees tight to their hip. Crossface and underhook stop the shrimp." to
        "Peito com peito atravessado sobre ele, joelhos colados no quadril. O crossface e o underhook impedem a fuga de quadril.",
    "Behind them with the seatbelt and both hooks in. The strongest position in the sport." to
        "Nas costas dele com a pegada cinto de segurança e os dois ganchos. A posição mais forte do esporte.",
    "One of their legs trapped between yours. Get the underhook and come up on your side." to
        "Uma das pernas dele presa entre as suas. Pegue o underhook e suba de lado.",
    "Control one arm at the wrist and pin it to your chest, then put your foot on their hip on the same side." to
        "Controle um braço pelo punho e prenda no seu peito, depois ponha o pé no quadril dele do mesmo lado.",
    "Shrimp out to that side to get an angle, then swing your other leg over their head." to
        "Faça a fuga de quadril para esse lado para ganhar ângulo e passe a outra perna por cima da cabeça dele.",
    "Squeeze your knees together, keep their thumb pointing up, and lift your hips slowly." to
        "Aperte os joelhos, mantenha o polegar dele para cima e levante o quadril devagar.",
    "Push one of their arms back to their hip and shoot the leg on that side over their shoulder." to
        "Empurre um braço dele de volta para o quadril e jogue a perna desse lado por cima do ombro dele.",
    "Pull their head down and lock your ankle behind your other knee." to
        "Puxe a cabeça dele para baixo e trave o tornozelo atrás do outro joelho.",
    "Angle your hips off to the side of the trapped arm." to
        "Gire o quadril para o lado do braço preso.",
    "Pull the head down and squeeze your knees together to finish." to
        "Puxe a cabeça para baixo e aperte os joelhos para finalizar.",
    "As they posture up, open your guard, sit up and post one hand behind you." to
        "Quando ele levantar a postura, abra a guarda, sente e apoie uma mão atrás de você.",
    "Reach your other arm over their shoulder to trap the arm on that side." to
        "Passe o outro braço por cima do ombro dele para prender o braço desse lado.",
    "Bump your hips up and into them, rolling them over the trapped side." to
        "Suba o quadril para dentro dele e role ele por cima do lado preso.",
    "Come up into mount." to
        "Suba para a montada.",
    "Grip collar and sleeve, then open your guard and shrimp to an angle." to
        "Pegue gola e manga, abra a guarda e faça a fuga de quadril para ganhar ângulo.",
    "Bring your top shin across their stomach and drop your bottom leg to the mat behind their knee." to
        "Atravesse a canela de cima na barriga dele e desça a perna de baixo no chão, atrás do joelho dele.",
    "Pull them onto your shin, then chop with the bottom leg as the top leg kicks, like scissors." to
        "Puxe ele para cima da canela e corte com a perna de baixo enquanto a de cima chuta, como uma tesoura.",
    "Follow them over into mount." to
        "Acompanhe ele e chegue na montada.",
    "Frame both hands on their hips, elbows pinned tight to your own ribs." to
        "Apoie as duas mãos no quadril dele, cotovelos colados nas suas costelas.",
    "Bridge once to lift their weight, then shrimp your hips out to one side." to
        "Faça uma ponte para tirar o peso dele e depois a fuga de quadril para um lado.",
    "Slide the bottom knee through the space and wedge it against their thigh." to
        "Passe o joelho de baixo pelo espaço e encaixe contra a coxa dele.",
    "Recover half guard, then repeat on the other side for full guard." to
        "Recupere a meia-guarda e repita do outro lado para fechar a guarda.",
    "Trap their wrist and pin it to your chest; trap their foot on that same side with your own foot." to
        "Prenda o punho dele no seu peito; prenda o pé dele do mesmo lado com o seu pé.",
    "Plant both feet and bridge explosively over your shoulder: hips up and toward their head." to
        "Plante os dois pés e faça uma ponte explosiva por cima do ombro: quadril para cima e na direção da cabeça dele.",
    "Follow them over the trapped side and land inside their closed guard." to
        "Acompanhe ele por cima do lado preso e caia dentro da guarda fechada dele.",
    "Pin one of their wrists to the mat beside their head, elbow bent, palm up." to
        "Prenda um punho dele no chão ao lado da cabeça, cotovelo dobrado, palma para cima.",
    "Slide your other hand under their upper arm and grip your own wrist: the figure-four." to
        "Passe a outra mão por baixo do braço dele e segure o seu próprio punho: a figura quatro.",
    "Keep their hand pinned to the mat and slide it down toward their hip." to
        "Mantenha a mão dele colada no chão e arraste em direção ao quadril dele.",
    "Lift their elbow slightly to finish." to
        "Levante um pouco o cotovelo dele para finalizar.",
    "Grab their far wrist and put a figure-four on it, your other arm going under their upper arm." to
        "Pegue o punho de longe dele e monte a figura quatro, com o outro braço por baixo do braço dele.",
    "Step your near leg over their head, or tight against it, to stop them rolling." to
        "Passe a perna de perto por cima da cabeça dele, ou cole nela, para ele não rolar.",
    "Lift their arm away from their body, keeping the elbow bent." to
        "Afaste o braço dele do corpo, mantendo o cotovelo dobrado.",
    "Rotate their hand behind their back to finish." to
        "Gire a mão dele para trás das costas para finalizar.",
    "From the seatbelt, slide your choking arm under their chin until the crook of your elbow is at their throat." to
        "Do cinto de segurança, passe o braço do estrangulamento por baixo do queixo até a dobra do cotovelo chegar na garganta.",
    "Grip your other biceps, and put that hand on the back of their head." to
        "Segure o seu outro bíceps e ponha essa mão atrás da cabeça dele.",
    "Keep your head tight beside theirs and bring your elbows together." to
        "Mantenha a cabeça colada ao lado da dele e junte os cotovelos.",
    "Expand your chest to finish. Don't just squeeze your arms." to
        "Expanda o peito para finalizar. Não aperte só os braços.",
    "Win the crossface or the underhook on their far side first." to
        "Ganhe primeiro o crossface ou o underhook do lado de longe.",
    "Slide your near knee diagonally across their thigh toward the mat on the far side." to
        "Passe o joelho de perto na diagonal por cima da coxa dele, em direção ao chão do outro lado.",
    "Keep your other leg back and wide for base, with your weight on your knee and chest." to
        "Deixe a outra perna para trás e aberta como base, com o peso no joelho e no peito.",
    "Cut all the way through, clear your trailing leg, and settle into side control." to
        "Atravesse até o fim, solte a perna de trás e se acomode no cem-quilos.",
    // Drills added with every position animated.
    "On your back, feet on their hips and grips on their sleeves. Keep your knees between you and them." to
        "De costas, pés no quadril dele e pegadas nas mangas. Mantenha os joelhos entre você e ele.",
    "Butterfly Guard" to
        "Guarda borboleta",
    "Seated, both feet hooked inside their thighs, chest up. Underhook, then lift with a hook." to
        "Sentado, os dois pés enganchados por dentro das coxas dele, peito para cima. Pegue o underhook e levante com um gancho.",
    "De La Riva" to
        "De La Riva",
    "Your leg hooks around their lead leg from outside, the other foot on their hip. Grip the ankle and a sleeve." to
        "Sua perna engancha a perna da frente dele por fora, o outro pé no quadril. Segure o tornozelo e uma manga.",
    "Knee on Belly" to
        "Joelho na barriga",
    "Shin across their stomach, far leg posted wide, hips up. Grip the collar and the far hip." to
        "Canela atravessada na barriga dele, perna de longe apoiada aberta, quadril alto. Segure a gola e o quadril de longe.",
    "North-South" to
        "Norte-sul",
    "Chest on their chest, head to their hips, your knees down by their head. Arms in, hips low." to
        "Peito no peito dele, cabeça para o quadril, joelhos no chão junto à cabeça dele. Braços para dentro, quadril baixo.",
    "Turtle" to
        "Tartaruga",
    "They are on knees and elbows; you are on their back, chest down, arms around them. Get the seatbelt first." to
        "Ele está de joelhos e cotovelos; você está nas costas dele, peito para baixo, braços em volta dele. Pegue o cinto de segurança primeiro.",
    "Both standing in a collar tie, knees bent, heads up. Hand fight for inside position before you shoot." to
        "Os dois em pé com pegada na nuca, joelhos flexionados, cabeça erguida. Lute pela posição de dentro antes de entrar.",
    "Kimura from Closed Guard" to
        "Kimura da guarda fechada",
    "When they post a hand on the mat, grab that wrist with your same-side hand." to
        "Quando ele apoiar uma mão no chão, segure esse punho com a sua mão do mesmo lado.",
    "Sit up, reach over their shoulder and grab your own wrist: the figure-four." to
        "Sente, passe o braço por cima do ombro dele e segure o seu próprio punho: o figure-four.",
    "Fall back to your side, open your guard and shrimp out for an angle." to
        "Caia de lado, abra a guarda e faça a fuga de quadril para ganhar ângulo.",
    "Rotate their hand behind their back, slowly, until they tap." to
        "Gire a mão dele para trás das costas, devagar, até ele bater.",
    "Guillotine from Closed Guard" to
        "Guilhotina da guarda fechada",
    "When their head drops forward, wrap your arm around the neck, forearm under the throat." to
        "Quando a cabeça dele cair para a frente, envolva o pescoço com o braço, antebraço sob a garganta.",
    "Grip your own wrist and keep their head tight to your chest." to
        "Segure o seu próprio punho e mantenha a cabeça dele colada ao seu peito.",
    "Close your guard high on their back." to
        "Feche a guarda alta nas costas dele.",
    "Arch back and pull your forearm up into their neck." to
        "Arqueie para trás e puxe o antebraço para cima contra o pescoço dele.",
    "Flower Sweep" to
        "Raspagem pêndulo",
    "Control one arm at the sleeve so they can't post with it." to
        "Controle um braço pela manga para ele não conseguir se apoiar com ele.",
    "Reach your other arm under their opposite leg and hook it." to
        "Passe o outro braço por baixo da perna oposta dele e enganche-a.",
    "Open your guard and swing one leg high like a pendulum." to
        "Abra a guarda e balance uma perna alta como um pêndulo.",
    "Chop them over toward the trapped arm and come up in mount." to
        "Derrube-o para o lado do braço preso e suba na montada.",
    "Armbar from Mount" to
        "Chave de braço da montada",
    "From high mount, trap one arm against your chest with both arms." to
        "Da montada alta, prenda um braço dele contra o seu peito com os dois braços.",
    "Post on their chest and swing your leg over their head, sitting close to the shoulder." to
        "Apoie no peito dele e passe a perna por cima da cabeça, sentando perto do ombro.",
    "Knees together, their thumb up, and lie back." to
        "Joelhos juntos, o polegar dele para cima, e deite para trás.",
    "Lift your hips slowly until they tap." to
        "Levante o quadril devagar até ele bater.",
    "Americana from Side Control" to
        "Americana do cem-quilos",
    "Pin their far wrist to the mat beside their head, elbow bent, palm up." to
        "Prenda o punho de longe dele no chão ao lado da cabeça, cotovelo dobrado, palma para cima.",
    "Slide your other hand under their upper arm and grip your own wrist." to
        "Passe a outra mão por baixo do braço dele e segure o seu próprio punho.",
    "Keep your chest heavy so they can't turn into you." to
        "Mantenha o peito pesado para ele não conseguir virar para você.",
    "Paint their hand toward their hip and lift the elbow, slowly." to
        "Deslize a mão dele pelo chão em direção ao quadril e levante o cotovelo, devagar.",
    "Side Control: Frame and Shrimp" to
        "Cem-quilos: enquadrar e fugir o quadril",
    "Build frames: forearm across their neck, other hand on their near hip." to
        "Monte as defesas: antebraço no pescoço dele, a outra mão no quadril de perto.",
    "Bridge into them to open a sliver of space." to
        "Faça a ponte contra ele para abrir um pouco de espaço.",
    "Shrimp your hips away and bring your near knee into the gap." to
        "Fuja o quadril para longe e coloque o joelho de perto no espaço.",
    "Get the knee shield in and recover your guard." to
        "Coloque o escudo de joelho e recupere a guarda.",
    "Bow and Arrow Choke" to
        "Estrangulamento arco e flecha",
    "From the back, feed your top hand deep into their far collar." to
        "Nas costas, coloque a mão de cima bem fundo na gola de longe dele.",
    "Let one hook go and grab their near pant leg at the knee." to
        "Solte um gancho e segure a calça dele de perto, na altura do joelho.",
    "Turn onto your side and swing your freed leg over their near hip." to
        "Vire de lado e passe a perna livre por cima do quadril de perto dele.",
    "Pull the collar and the leg in opposite directions to finish." to
        "Puxe a gola e a perna em direções opostas para finalizar.",
    "Old School Sweep" to
        "Raspagem old school",
    "Win the deep underhook and come up onto your side." to
        "Ganhe o underhook profundo e suba de lado.",
    "Reach under and grab the ankle of the leg trapped between yours." to
        "Passe por baixo e segure o tornozelo da perna presa entre as suas.",
    "Drive forward with your underhook and head; they can't post the trapped leg." to
        "Empurre para a frente com o underhook e a cabeça; ele não consegue apoiar a perna presa.",
    "They tip over: come up on top." to
        "Ele tomba: suba por cima.",
    "Close the distance and change levels by bending your knees." to
        "Feche a distância e mude de nível dobrando os joelhos.",
    "Take a deep step between their feet, knee down near their front foot." to
        "Dê um passo fundo entre os pés dele, joelho no chão perto do pé da frente.",
    "Wrap both legs behind the knees, head tight to their side." to
        "Envolva as duas pernas atrás dos joelhos, cabeça colada na lateral dele.",
    "Drive through them, turning the corner, and land on top." to
        "Empurre através dele, virando para o lado, e caia por cima.",
    "Osoto Gari" to
        "Osoto gari",
    "Grip sleeve and collar and push their weight back onto one heel." to
        "Segure manga e gola e empurre o peso dele para trás, sobre um calcanhar.",
    "Step your support foot beside their foot, chest to chest." to
        "Coloque o pé de apoio ao lado do pé dele, peito com peito.",
    "Swing your leg past theirs and reap it backward, thigh against thigh." to
        "Passe a perna pela dele e ceife-a para trás, coxa contra coxa.",
    "They fall onto their back; keep your balance and hold the grips." to
        "Ele cai de costas; mantenha o equilíbrio e as pegadas.",
    "Tripod Sweep" to
        "Raspagem tripé",
    "Grab the heel of one of their legs." to
        "Segure o calcanhar de uma das pernas dele.",
    "Hook your foot behind that same ankle so it can't step back." to
        "Enganche o pé atrás desse mesmo tornozelo para ele não conseguir dar um passo para trás.",
    "Push their other hip with your free foot, straightening your leg." to
        "Empurre o outro quadril dele com o pé livre, esticando a perna.",
    "As they fall back, come up on top." to
        "Quando ele cair para trás, suba por cima.",
    "Grip both their legs at the knees." to
        "Segure as duas pernas dele nos joelhos.",
    "Push the legs to one side and pin them to the mat." to
        "Empurre as pernas para um lado e prenda-as no chão.",
    "Circle around to the other side, staying low." to
        "Contorne para o outro lado, ficando baixo.",
    "Settle into side control, chest down, before you let go." to
        "Estabilize no cem-quilos, peito para baixo, antes de soltar.",
    "Back Take from Turtle" to
        "Pegada das costas a partir da tartaruga",
    "Chest on their back and take a seatbelt grip." to
        "Peito nas costas dele e pegue o cinto de segurança.",
    "Put in the near-side hook, keeping your chest pressed to them." to
        "Coloque o gancho do lado de perto, mantendo o peito colado nele.",
    "Roll to your side, pulling them on top of you, and put in the second hook." to
        "Role de lado, puxando-o por cima de você, e coloque o segundo gancho.",
    "Settle into back control with the seatbelt tight." to
        "Estabilize na pegada das costas com o cinto de segurança firme.",
    "Armbar from Knee on Belly" to
        "Chave de braço do joelho na barriga",
    "When they push your knee, grab that arm and pull it up." to
        "Quando ele empurrar o seu joelho, segure esse braço e puxe-o para cima.",
    "Step your far leg around their head." to
        "Passe a perna de longe em volta da cabeça dele.",
    "Sit down close to their shoulder, knees together, thumb up." to
        "Sente perto do ombro dele, joelhos juntos, polegar para cima.",
    "Lie back and lift your hips slowly." to
        "Deite para trás e levante o quadril devagar.",
    "North-South Choke" to
        "Estrangulamento norte-sul",
    "Wrap your arm under their neck, their near arm trapped outside." to
        "Passe o braço por baixo do pescoço dele, com o braço de perto dele preso por fora.",
    "Grip your own wrist, ribs tight against their neck." to
        "Segure o seu próprio punho, costelas coladas ao pescoço dele.",
    "Sprawl your hips back and drop your chest to close the choke." to
        "Estenda o quadril para trás e abaixe o peito para fechar o estrangulamento.",
    "Hold until they tap; keep your hips heavy." to
        "Segure até ele bater; mantenha o quadril pesado.",
    "Butterfly Hook Sweep" to
        "Raspagem de gancho da borboleta",
    "Win an underhook on one side and control their other arm." to
        "Ganhe um underhook de um lado e controle o outro braço dele.",
    "Fall to your side toward the arm you control, pulling them onto you." to
        "Caia de lado para o lado do braço que você controla, puxando-o para cima de você.",
    "Lift with the hook, raising their leg as you roll." to
        "Levante com o gancho, erguendo a perna dele enquanto rola.",
    "Follow through and land on top in mount." to
        "Acompanhe o movimento e termine por cima, na montada.",
)

private fun contentEs(): Map<String, String> = mapOf(
    "Armbar from Closed Guard" to
        "Palanca de brazo desde la guardia cerrada",
    "Closed Guard" to
        "Guardia cerrada",
    "The first submission most people learn, and still one of the most reliable from guard." to
        "La primera sumisión que aprende casi todo el mundo, y sigue siendo de las más fiables desde la guardia.",
    "Break posture before you climb: a tall opponent pulls the arm out" to
        "Rompe la postura antes de subir: un rival erguido saca el brazo",
    "Angle off by putting your foot on the hip" to
        "Sal en ángulo apoyando el pie en su cadera",
    "Pinch your knees and lift your hips, thumb pointing up" to
        "Cierra las rodillas y sube la cadera, con su pulgar hacia arriba",
    "Crossing the feet too early and letting them stack you" to
        "Cruzar los pies demasiado pronto y dejar que te apile",
    "Pulling the arm across your chest instead of lifting the hips" to
        "Tirar del brazo sobre tu pecho en vez de subir la cadera",
    "Triangle Choke from Closed Guard" to
        "Triángulo desde la guardia cerrada",
    "When they pull the arm out of your armbar, the triangle is waiting." to
        "Cuando saca el brazo de tu palanca, el triángulo te está esperando.",
    "One arm in, one arm out" to
        "Un brazo dentro, un brazo fuera",
    "Cut the angle so your leg crosses the back of the neck" to
        "Corta el ángulo para que tu pierna cruce por detrás del cuello",
    "Pull the head down before you squeeze" to
        "Baja su cabeza antes de apretar",
    "Locking it straight on, with no angle" to
        "Cerrarlo de frente, sin ángulo",
    "Leaving the trapped arm free to posture out" to
        "Dejar libre el brazo atrapado para que recupere la postura",
    "Scissor Sweep" to
        "Barrida de tijera",
    "A gi sweep that teaches you to off-balance before you kick." to
        "Una barrida con gi que te enseña a desequilibrar antes de patear.",
    "Grip the collar and the same-side sleeve" to
        "Agarra el cuello y la manga del mismo lado",
    "Shin across the belly, knee at their chest" to
        "Espinilla cruzada en el abdomen, rodilla en su pecho",
    "Pull them onto the shin, then chop the far leg" to
        "Súbelo a tu espinilla y corta la pierna de atrás",
    "Kicking before they are off-balance" to
        "Patear antes de que esté desequilibrado",
    "Lying flat instead of on your side" to
        "Quedarte plano en vez de de lado",
    "Hip Bump Sweep" to
        "Barrida de cadera",
    "Sit up into them when they posture, and roll into mount." to
        "Siéntate hacia él cuando recupere la postura y rueda a la montada.",
    "Sit up as they post their hands" to
        "Siéntate cuando apoye las manos",
    "Post on one hand and lift the hips into their shoulder" to
        "Apóyate en una mano y lleva la cadera a su hombro",
    "Overhook the arm so they cannot base" to
        "Pasa el brazo por encima del suyo para que no pueda apoyarse",
    "Sitting up halfway and getting flattened" to
        "Sentarte a medias y que te aplaste",
    "Bumping without trapping the arm" to
        "Empujar con la cadera sin atrapar el brazo",
    "Knee Cut Pass" to
        "Pase de rodilla cortando",
    "Half Guard" to
        "Media guardia",
    "The highest-percentage pass in modern competition, gi or no-gi." to
        "El pase más efectivo de la competición moderna, con gi o sin gi.",
    "Kill the underhook battle first" to
        "Gana primero la pelea por el underhook",
    "Shoulder pressure into the jaw line" to
        "Presión del hombro en la línea de la mandíbula",
    "Slice slowly; do not jump to the far side" to
        "Corta despacio; no saltes al otro lado",
    "Cutting without controlling the far arm" to
        "Cortar sin controlar el brazo lejano",
    "Letting them get the underhook and come up" to
        "Dejar que consiga el underhook y se levante",
    "Toreando Pass" to
        "Pase torero",
    "Open Guard" to
        "Guardia abierta",
    "Push the legs to one side and run around them." to
        "Empuja las piernas hacia un lado y rodéalas.",
    "Grip the pants at the knees" to
        "Agarra el pantalón a la altura de las rodillas",
    "Throw the legs to the mat, then step wide" to
        "Lanza las piernas al tapiz y da un paso amplio",
    "Land chest to chest before they turn in" to
        "Llega pecho con pecho antes de que se gire hacia ti",
    "Standing too upright and getting pulled into guard" to
        "Quedarte demasiado erguido y que te meta en su guardia",
    "Back Escape: Shoulder Walk" to
        "Escape de la espalda: caminar con los hombros",
    "Back Control" to
        "Control de espalda",
    "Get your shoulders to the mat on the side of the bottom hook." to
        "Lleva los hombros al tapiz del lado del gancho de abajo.",
    "Two-on-one the choking hand first" to
        "Primero controla con las dos manos la mano que estrangula",
    "Walk your shoulders toward the bottom hook" to
        "Camina con los hombros hacia el gancho de abajo",
    "Clear the top leg and turn in" to
        "Saca la pierna de arriba y gírate hacia él",
    "Turning to the wrong side" to
        "Girar hacia el lado equivocado",
    "Defending the choke with one hand" to
        "Defender el estrangulamiento con una sola mano",
    "Elbow-Knee Escape from Mount" to
        "Escape codo-rodilla desde la montada",
    "Mount" to
        "Montada",
    "Make space with frames, then shrimp your knee back inside." to
        "Crea espacio con los marcos y haz la salida de cadera para volver a meter la rodilla.",
    "Frame on the hip, not the chest" to
        "Apoya en la cadera, no en el pecho",
    "Turn on your side and shrimp" to
        "Ponte de lado y haz la salida de cadera",
    "Recover half guard, then full guard" to
        "Recupera la media guardia y luego la guardia completa",
    "Pushing with straight arms" to
        "Empujar con los brazos estirados",
    "Staying flat on your back" to
        "Quedarte plano de espaldas",
    "Upa: Trap and Roll" to
        "Upa: atrapar y rodar",
    "The first escape from mount: trap one side, bridge, and roll them over it." to
        "El primer escape de la montada: atrapa un lado, haz el puente y hazlo rodar por encima.",
    "Trap the wrist and the foot on the same side" to
        "Atrapa la muñeca y el pie del mismo lado",
    "Bridge over your shoulder, toward their head" to
        "Puente por encima de tu hombro, hacia su cabeza",
    "Land inside their closed guard" to
        "Cae dentro de su guardia cerrada",
    "Trapping the arm but not the foot, so they post and stay on top" to
        "Atrapar el brazo pero no el pie, y que se apoye y siga arriba",
    "Americana from Mount" to
        "Americana desde la montada",
    "A shoulder lock for when they push on your chest from bottom mount." to
        "Una llave de hombro para cuando empuja tu pecho desde abajo de la montada.",
    "Pin the wrist beside their head, palm up" to
        "Fija la muñeca junto a su cabeza, palma arriba",
    "Figure-four under their upper arm" to
        "Figura cuatro por debajo de su brazo",
    "Paint the hand down toward the hip, then lift the elbow" to
        "Arrastra la mano hacia la cadera y luego levanta el codo",
    "Letting the back of their hand leave the mat" to
        "Dejar que el dorso de su mano se despegue del tapiz",
    "Rear Naked Choke" to
        "Mata león",
    "The highest-percentage finish in grappling." to
        "El final más efectivo del grappling.",
    "Choking arm deep, elbow under the chin" to
        "Brazo que estrangula profundo, codo bajo el mentón",
    "Hand to bicep, other hand behind the head" to
        "Mano al bíceps, la otra mano detrás de la cabeza",
    "Expand the chest; do not just squeeze the arms" to
        "Expande el pecho; no aprietes solo con los brazos",
    "Choking the jaw" to
        "Estrangular la mandíbula",
    "Losing the hooks while you set it up" to
        "Perder los ganchos mientras lo preparas",
    "Heel Hook from Ashi Garami" to
        "Heel hook desde ashi garami",
    "Ashi Garami" to
        "Ashi garami",
    "Control the knee line first; the finish is the easy part." to
        "Controla primero la línea de la rodilla; finalizar es lo fácil.",
    "Hide the heel in the crook of your elbow" to
        "Esconde el talón en el pliegue del codo",
    "Pinch the knees to control the hip" to
        "Cierra las rodillas para controlar la cadera",
    "Rotate your torso, not your arms, and do it slowly" to
        "Gira el torso, no los brazos, y hazlo despacio",
    "Cranking before the knee line is controlled" to
        "Torcer antes de controlar la línea de la rodilla",
    "Finishing fast in training" to
        "Finalizar rápido en el entrenamiento",
    "Double Leg Takedown" to
        "Derribo a dos piernas",
    "Standing" to
        "De pie",
    "Change levels, penetrate, and drive through." to
        "Baja el nivel, penetra y empuja hasta el final.",
    "Level change before the shot" to
        "Cambia de nivel antes del tiro",
    "Head on the outside, ear to the ribs" to
        "Cabeza por fuera, oreja contra las costillas",
    "Drive at an angle, not straight back" to
        "Empuja en ángulo, no hacia atrás en línea recta",
    "Reaching from too far away" to
        "Tirar desde demasiado lejos",
    "Head down and in, where the guillotine is" to
        "Cabeza baja y hacia dentro, donde está la guillotina",
    "Berimbolo" to
        "Berimbolo",
    "De La Riva Guard" to
        "Guardia De La Riva",
    "Invert under them from De La Riva and come up on the back." to
        "Inviértete por debajo desde la De La Riva y sube a la espalda.",
    "Belt grip before you invert" to
        "Agarra el cinturón antes de invertirte",
    "Kick the DLR hook to off-balance" to
        "Patea el gancho De La Riva para desequilibrar",
    "Follow the hips, not the shoulders" to
        "Sigue la cadera, no los hombros",
    "Inverting with no grip" to
        "Invertirte sin agarre",
    "Letting them square up while you spin" to
        "Dejar que se cuadre mientras giras",
    "Kimura from Side Control" to
        "Kimura desde el control lateral",
    "Side Control" to
        "Control lateral",
    "Isolate the far arm when they frame on your neck." to
        "Aísla el brazo lejano cuando te apoya en el cuello.",
    "Figure-four grip with the wrist above the elbow" to
        "Agarre en figura cuatro con la muñeca por encima del codo",
    "Step over the head to trap the shoulder" to
        "Pasa por encima de la cabeza para atrapar el hombro",
    "Rotate toward their head" to
        "Gira hacia su cabeza",
    "Bending the arm toward the feet" to
        "Doblar el brazo hacia los pies",
    "Leaving their elbow off the mat" to
        "Dejar su codo despegado del tapiz",
    "Single Leg X Entry" to
        "Entrada a single leg X",
    "Get under their base and enter the legs." to
        "Métete bajo su base y entra en las piernas.",
    "Elevate the leg before you enter" to
        "Eleva la pierna antes de entrar",
    "Outside foot on the hip, inside foot behind the knee" to
        "Pie de fuera en la cadera, pie de dentro detrás de la rodilla",
    "Hug the leg to your chest" to
        "Abraza la pierna contra tu pecho",
    "Entering from too far away" to
        "Entrar desde demasiado lejos",
    "Letting them step over" to
        "Dejar que pase la pierna por encima",
    "First Month on the Mat" to
        "Primer mes en el tatami",
    "Survive, then score" to
        "Sobrevive y luego puntúa",
    "The four things a new white belt needs in their first month: how to get out from under someone, and two ways to get on top." to
        "Las cuatro cosas que necesita un cinturón blanco en su primer mes: cómo salir de abajo y dos formas de quedar arriba.",
    "Survive" to
        "Sobrevivir",
    "Get out from bad spots without panicking." to
        "Salir de malas posiciones sin entrar en pánico.",
    "Elbow-knee escape" to
        "Escape codo-rodilla",
    "Frame, turn, shrimp. Twenty a side, slowly." to
        "Marco, giro, salida de cadera. Veinte por lado, despacio.",
    "Shrimping drill" to
        "Drill de salida de cadera",
    "Up and down the mat. Hips back, not up." to
        "De un lado a otro del tatami. Cadera atrás, no arriba.",
    "Score" to
        "Puntuar",
    "Two ways to end up on top." to
        "Dos formas de terminar arriba.",
    "Double leg takedown" to
        "Derribo a dos piernas",
    "Level change first. Partner gives light resistance." to
        "Primero cambia de nivel. El compañero da una resistencia ligera.",
    "Scissor sweep" to
        "Barrida de tijera",
    "Off-balance, then chop. Alternate sides." to
        "Desequilibra y luego corta. Alterna los lados.",
    "Closed Guard Fundamentals" to
        "Fundamentos de la guardia cerrada",
    "The three attacks every white belt needs" to
        "Los tres ataques que necesita todo cinturón blanco",
    "Posture control, then the armbar, triangle and sweep trio that shares one setup. Drill these until they are reflexes." to
        "Control de la postura, y luego el trío de palanca de brazo, triángulo y barrida que comparten la misma preparación. Practícalos hasta que sean reflejos.",
    "Controlling the posture" to
        "Controlar la postura",
    "Nothing works until they cannot sit up." to
        "Nada funciona mientras pueda sentarse.",
    "Breaking the posture" to
        "Romper la postura",
    "Heels down, knees pinched. Break the posture before you touch a grip." to
        "Talones abajo, rodillas cerradas. Rompe la postura antes de tocar un agarre.",
    "Grip fighting from closed guard" to
        "Lucha de agarres desde la guardia cerrada",
    "Strip their grips, then take your own: collar and sleeve." to
        "Quita sus agarres y luego toma los tuyos: cuello y manga.",
    "The attack trio" to
        "El trío de ataques",
    "One setup, three finishes." to
        "Una preparación, tres finalizaciones.",
    "Armbar" to
        "Palanca de brazo",
    "Foot on the hip to angle off. Ten a side." to
        "Pie en la cadera para salir en ángulo. Diez por lado.",
    "Triangle" to
        "Triángulo",
    "From the failed armbar: they pull the arm, you shoot the leg." to
        "Desde la palanca fallida: saca el brazo y tú subes la pierna.",
    "Hip bump sweep" to
        "Barrida de cadera",
    "When they posture up, sit up into them." to
        "Cuando recupera la postura, siéntate hacia él.",
    "Leg Lock System" to
        "Sistema de llaves de pierna",
    "Entries, control, and safe finishes" to
        "Entradas, control y finalizaciones seguras",
    "A no-gi leg lock game built around control of the knee line. For experienced grapplers." to
        "Un juego de llaves de pierna sin gi, construido alrededor del control de la línea de la rodilla. Para competidores con experiencia.",
    "Entries" to
        "Entradas",
    "Get to the legs." to
        "Llegar a las piernas.",
    "Single leg X entry" to
        "Entrada a single leg X",
    "Elevate first." to
        "Primero eleva.",
    "Ashi garami control" to
        "Control de ashi garami",
    "Hold the position through their escapes." to
        "Mantén la posición mientras intenta escapar.",
    "Finishing" to
        "Finalizar",
    "Slowly, always." to
        "Despacio, siempre.",
    "Heel hook mechanics" to
        "Mecánica del heel hook",
    "Tap early, finish slowly." to
        "Golpea pronto, finaliza despacio.",
    "Dawn fundamentals" to
        "Fundamentos al amanecer",
    "Competition no-gi" to
        "No-gi de competición",
    "Evening gi class" to
        "Clase de gi por la noche",
    "Saturday open mat" to
        "Open mat del sábado",
    "Sunday open mat" to
        "Open mat del domingo",
    "Twenty a side before every class this week." to
        "Veinte por lado antes de cada clase de esta semana.",
    "Work through this before the beginners' class." to
        "Hazlo antes de la clase de principiantes.",
    "You on your back with your legs locked around their waist. Break their posture before you attack." to
        "Tú de espaldas con las piernas cerradas en su cintura. Rompe su postura antes de atacar.",
    "Sitting on their hips, knees tight to their ribs. Ride the bridge; keep your weight low." to
        "Sentado sobre su cadera, rodillas pegadas a sus costillas. Acompaña el puente; mantén el peso bajo.",
    "Chest to chest across them, knees tight to their hip. Crossface and underhook stop the shrimp." to
        "Pecho con pecho cruzado sobre él, rodillas pegadas a su cadera. El crossface y el underhook frenan la salida de cadera.",
    "Behind them with the seatbelt and both hooks in. The strongest position in the sport." to
        "Detrás de él con el agarre de cinturón de seguridad y los dos ganchos. La posición más fuerte de este deporte.",
    "One of their legs trapped between yours. Get the underhook and come up on your side." to
        "Una de sus piernas atrapada entre las tuyas. Consigue el underhook y sube de lado.",
    "Control one arm at the wrist and pin it to your chest, then put your foot on their hip on the same side." to
        "Controla un brazo por la muñeca y pégalo a tu pecho, luego pon el pie en su cadera del mismo lado.",
    "Shrimp out to that side to get an angle, then swing your other leg over their head." to
        "Haz la salida de cadera hacia ese lado para ganar ángulo y pasa la otra pierna por encima de su cabeza.",
    "Squeeze your knees together, keep their thumb pointing up, and lift your hips slowly." to
        "Aprieta las rodillas, mantén su pulgar hacia arriba y sube la cadera despacio.",
    "Push one of their arms back to their hip and shoot the leg on that side over their shoulder." to
        "Empuja uno de sus brazos hacia su cadera y sube la pierna de ese lado por encima de su hombro.",
    "Pull their head down and lock your ankle behind your other knee." to
        "Baja su cabeza y traba el tobillo detrás de tu otra rodilla.",
    "Angle your hips off to the side of the trapped arm." to
        "Gira la cadera hacia el lado del brazo atrapado.",
    "Pull the head down and squeeze your knees together to finish." to
        "Baja la cabeza y aprieta las rodillas para finalizar.",
    "As they posture up, open your guard, sit up and post one hand behind you." to
        "Cuando recupere la postura, abre la guardia, siéntate y apoya una mano detrás de ti.",
    "Reach your other arm over their shoulder to trap the arm on that side." to
        "Pasa el otro brazo por encima de su hombro para atrapar el brazo de ese lado.",
    "Bump your hips up and into them, rolling them over the trapped side." to
        "Sube la cadera hacia él y hazlo rodar por el lado atrapado.",
    "Come up into mount." to
        "Sube a la montada.",
    "Grip collar and sleeve, then open your guard and shrimp to an angle." to
        "Agarra cuello y manga, abre la guardia y haz la salida de cadera para ganar ángulo.",
    "Bring your top shin across their stomach and drop your bottom leg to the mat behind their knee." to
        "Cruza la espinilla de arriba en su abdomen y baja la pierna de abajo al tapiz, detrás de su rodilla.",
    "Pull them onto your shin, then chop with the bottom leg as the top leg kicks, like scissors." to
        "Súbelo a tu espinilla y corta con la pierna de abajo mientras la de arriba patea, como una tijera.",
    "Follow them over into mount." to
        "Acompáñalo hasta la montada.",
    "Frame both hands on their hips, elbows pinned tight to your own ribs." to
        "Apoya las dos manos en su cadera, con los codos pegados a tus costillas.",
    "Bridge once to lift their weight, then shrimp your hips out to one side." to
        "Haz un puente para quitarte su peso y luego la salida de cadera hacia un lado.",
    "Slide the bottom knee through the space and wedge it against their thigh." to
        "Mete la rodilla de abajo por el espacio y encájala contra su muslo.",
    "Recover half guard, then repeat on the other side for full guard." to
        "Recupera la media guardia y repite del otro lado para la guardia completa.",
    "Trap their wrist and pin it to your chest; trap their foot on that same side with your own foot." to
        "Atrapa su muñeca contra tu pecho; atrapa su pie del mismo lado con tu propio pie.",
    "Plant both feet and bridge explosively over your shoulder: hips up and toward their head." to
        "Planta los dos pies y haz un puente explosivo por encima de tu hombro: cadera arriba y hacia su cabeza.",
    "Follow them over the trapped side and land inside their closed guard." to
        "Acompáñalo por el lado atrapado y cae dentro de su guardia cerrada.",
    "Pin one of their wrists to the mat beside their head, elbow bent, palm up." to
        "Fija una de sus muñecas al tapiz junto a su cabeza, codo doblado, palma arriba.",
    "Slide your other hand under their upper arm and grip your own wrist: the figure-four." to
        "Pasa la otra mano por debajo de su brazo y agarra tu propia muñeca: la figura cuatro.",
    "Keep their hand pinned to the mat and slide it down toward their hip." to
        "Mantén su mano pegada al tapiz y arrástrala hacia su cadera.",
    "Lift their elbow slightly to finish." to
        "Levanta un poco su codo para finalizar.",
    "Grab their far wrist and put a figure-four on it, your other arm going under their upper arm." to
        "Agarra su muñeca lejana y móntale la figura cuatro, con tu otro brazo por debajo de su brazo.",
    "Step your near leg over their head, or tight against it, to stop them rolling." to
        "Pasa la pierna cercana por encima de su cabeza, o pégala a ella, para que no ruede.",
    "Lift their arm away from their body, keeping the elbow bent." to
        "Separa su brazo del cuerpo, manteniendo el codo doblado.",
    "Rotate their hand behind their back to finish." to
        "Gira su mano hacia su espalda para finalizar.",
    "From the seatbelt, slide your choking arm under their chin until the crook of your elbow is at their throat." to
        "Desde el cinturón de seguridad, pasa el brazo que estrangula bajo su mentón hasta que el pliegue del codo quede en su garganta.",
    "Grip your other biceps, and put that hand on the back of their head." to
        "Agarra tu otro bíceps y pon esa mano detrás de su cabeza.",
    "Keep your head tight beside theirs and bring your elbows together." to
        "Mantén tu cabeza pegada a la suya y junta los codos.",
    "Expand your chest to finish. Don't just squeeze your arms." to
        "Expande el pecho para finalizar. No aprietes solo con los brazos.",
    "Win the crossface or the underhook on their far side first." to
        "Gana primero el crossface o el underhook del lado lejano.",
    "Slide your near knee diagonally across their thigh toward the mat on the far side." to
        "Pasa la rodilla cercana en diagonal sobre su muslo, hacia el tapiz del otro lado.",
    "Keep your other leg back and wide for base, with your weight on your knee and chest." to
        "Deja la otra pierna atrás y abierta como base, con el peso en la rodilla y el pecho.",
    "Cut all the way through, clear your trailing leg, and settle into side control." to
        "Corta hasta el final, libera la pierna de atrás y asiéntate en el control lateral.",
    // Drills added with every position animated.
    "On your back, feet on their hips and grips on their sleeves. Keep your knees between you and them." to
        "De espaldas, pies en su cadera y agarres en sus mangas. Mantén las rodillas entre tú y él.",
    "Butterfly Guard" to
        "Guardia mariposa",
    "Seated, both feet hooked inside their thighs, chest up. Underhook, then lift with a hook." to
        "Sentado, los dos pies enganchados por dentro de sus muslos, pecho arriba. Toma el underhook y levanta con un gancho.",
    "De La Riva" to
        "De La Riva",
    "Your leg hooks around their lead leg from outside, the other foot on their hip. Grip the ankle and a sleeve." to
        "Tu pierna engancha su pierna adelantada por fuera, el otro pie en su cadera. Agarra el tobillo y una manga.",
    "Knee on Belly" to
        "Rodilla en el vientre",
    "Shin across their stomach, far leg posted wide, hips up. Grip the collar and the far hip." to
        "Espinilla cruzada sobre su estómago, la pierna lejana apoyada abierta, cadera alta. Agarra el cuello y la cadera lejana.",
    "North-South" to
        "Norte-sur",
    "Chest on their chest, head to their hips, your knees down by their head. Arms in, hips low." to
        "Pecho sobre su pecho, cabeza hacia su cadera, rodillas en el suelo junto a su cabeza. Brazos adentro, cadera baja.",
    "Turtle" to
        "Tortuga",
    "They are on knees and elbows; you are on their back, chest down, arms around them. Get the seatbelt first." to
        "Él está sobre rodillas y codos; tú sobre su espalda, pecho abajo, brazos alrededor de él. Toma primero el cinturón de seguridad.",
    "Both standing in a collar tie, knees bent, heads up. Hand fight for inside position before you shoot." to
        "Los dos de pie con agarre de nuca, rodillas flexionadas, cabeza arriba. Pelea por la posición interior antes de entrar.",
    "Kimura from Closed Guard" to
        "Kimura desde la guardia cerrada",
    "When they post a hand on the mat, grab that wrist with your same-side hand." to
        "Cuando apoye una mano en el suelo, agarra esa muñeca con tu mano del mismo lado.",
    "Sit up, reach over their shoulder and grab your own wrist: the figure-four." to
        "Siéntate, pasa el brazo por encima de su hombro y agarra tu propia muñeca: la figura cuatro.",
    "Fall back to your side, open your guard and shrimp out for an angle." to
        "Cae de lado, abre la guardia y haz el escape de cadera para ganar ángulo.",
    "Rotate their hand behind their back, slowly, until they tap." to
        "Gira su mano detrás de su espalda, despacio, hasta que palmee.",
    "Guillotine from Closed Guard" to
        "Guillotina desde la guardia cerrada",
    "When their head drops forward, wrap your arm around the neck, forearm under the throat." to
        "Cuando su cabeza caiga hacia delante, rodea el cuello con el brazo, antebrazo bajo la garganta.",
    "Grip your own wrist and keep their head tight to your chest." to
        "Agarra tu propia muñeca y mantén su cabeza pegada a tu pecho.",
    "Close your guard high on their back." to
        "Cierra la guardia alta sobre su espalda.",
    "Arch back and pull your forearm up into their neck." to
        "Arquéate hacia atrás y tira del antebrazo hacia arriba contra su cuello.",
    "Flower Sweep" to
        "Barrida péndulo",
    "Control one arm at the sleeve so they can't post with it." to
        "Controla un brazo por la manga para que no pueda apoyarse con él.",
    "Reach your other arm under their opposite leg and hook it." to
        "Pasa el otro brazo por debajo de su pierna contraria y engánchala.",
    "Open your guard and swing one leg high like a pendulum." to
        "Abre la guardia y balancea una pierna alta como un péndulo.",
    "Chop them over toward the trapped arm and come up in mount." to
        "Tíralo hacia el lado del brazo atrapado y sube a la montada.",
    "Armbar from Mount" to
        "Palanca de brazo desde la montada",
    "From high mount, trap one arm against your chest with both arms." to
        "Desde la montada alta, atrapa uno de sus brazos contra tu pecho con los dos brazos.",
    "Post on their chest and swing your leg over their head, sitting close to the shoulder." to
        "Apóyate en su pecho y pasa la pierna por encima de su cabeza, sentándote cerca del hombro.",
    "Knees together, their thumb up, and lie back." to
        "Rodillas juntas, su pulgar hacia arriba, y túmbate hacia atrás.",
    "Lift your hips slowly until they tap." to
        "Sube la cadera despacio hasta que palmee.",
    "Americana from Side Control" to
        "Americana desde el control lateral",
    "Pin their far wrist to the mat beside their head, elbow bent, palm up." to
        "Fija su muñeca lejana al suelo junto a su cabeza, codo doblado, palma arriba.",
    "Slide your other hand under their upper arm and grip your own wrist." to
        "Pasa la otra mano por debajo de su brazo y agarra tu propia muñeca.",
    "Keep your chest heavy so they can't turn into you." to
        "Mantén el pecho pesado para que no pueda girarse hacia ti.",
    "Paint their hand toward their hip and lift the elbow, slowly." to
        "Desliza su mano por el suelo hacia su cadera y levanta el codo, despacio.",
    "Side Control: Frame and Shrimp" to
        "Control lateral: marco y escape de cadera",
    "Build frames: forearm across their neck, other hand on their near hip." to
        "Arma los marcos: antebrazo sobre su cuello, la otra mano en su cadera cercana.",
    "Bridge into them to open a sliver of space." to
        "Haz el puente contra él para abrir un poco de espacio.",
    "Shrimp your hips away and bring your near knee into the gap." to
        "Escapa la cadera hacia fuera y mete la rodilla cercana en el hueco.",
    "Get the knee shield in and recover your guard." to
        "Pon el escudo de rodilla y recupera la guardia.",
    "Bow and Arrow Choke" to
        "Estrangulación arco y flecha",
    "From the back, feed your top hand deep into their far collar." to
        "Desde la espalda, mete la mano de arriba bien profunda en su cuello lejano.",
    "Let one hook go and grab their near pant leg at the knee." to
        "Suelta un gancho y agarra su pantalón cercano a la altura de la rodilla.",
    "Turn onto your side and swing your freed leg over their near hip." to
        "Gira de lado y pasa la pierna libre por encima de su cadera cercana.",
    "Pull the collar and the leg in opposite directions to finish." to
        "Tira del cuello y de la pierna en direcciones opuestas para finalizar.",
    "Old School Sweep" to
        "Barrida old school",
    "Win the deep underhook and come up onto your side." to
        "Gana el underhook profundo y súbete de lado.",
    "Reach under and grab the ankle of the leg trapped between yours." to
        "Pasa por debajo y agarra el tobillo de la pierna atrapada entre las tuyas.",
    "Drive forward with your underhook and head; they can't post the trapped leg." to
        "Empuja hacia delante con el underhook y la cabeza; no puede apoyar la pierna atrapada.",
    "They tip over: come up on top." to
        "Se cae: sube arriba.",
    "Close the distance and change levels by bending your knees." to
        "Acorta la distancia y cambia de nivel doblando las rodillas.",
    "Take a deep step between their feet, knee down near their front foot." to
        "Da un paso profundo entre sus pies, rodilla al suelo cerca de su pie adelantado.",
    "Wrap both legs behind the knees, head tight to their side." to
        "Rodea las dos piernas por detrás de las rodillas, cabeza pegada a su costado.",
    "Drive through them, turning the corner, and land on top." to
        "Empuja a través de él, girando la esquina, y cae arriba.",
    "Osoto Gari" to
        "Osoto gari",
    "Grip sleeve and collar and push their weight back onto one heel." to
        "Agarra manga y cuello y empuja su peso hacia atrás sobre un talón.",
    "Step your support foot beside their foot, chest to chest." to
        "Pon el pie de apoyo junto a su pie, pecho con pecho.",
    "Swing your leg past theirs and reap it backward, thigh against thigh." to
        "Pasa la pierna junto a la suya y siégala hacia atrás, muslo contra muslo.",
    "They fall onto their back; keep your balance and hold the grips." to
        "Cae de espaldas; mantén el equilibrio y los agarres.",
    "Tripod Sweep" to
        "Barrida trípode",
    "Grab the heel of one of their legs." to
        "Agarra el talón de una de sus piernas.",
    "Hook your foot behind that same ankle so it can't step back." to
        "Engancha el pie detrás de ese mismo tobillo para que no pueda dar un paso atrás.",
    "Push their other hip with your free foot, straightening your leg." to
        "Empuja su otra cadera con el pie libre, estirando la pierna.",
    "As they fall back, come up on top." to
        "Cuando caiga hacia atrás, sube arriba.",
    "Grip both their legs at the knees." to
        "Agarra sus dos piernas por las rodillas.",
    "Push the legs to one side and pin them to the mat." to
        "Empuja las piernas hacia un lado y fíjalas al suelo.",
    "Circle around to the other side, staying low." to
        "Rodea hacia el otro lado, manteniéndote bajo.",
    "Settle into side control, chest down, before you let go." to
        "Asiéntate en el control lateral, pecho abajo, antes de soltar.",
    "Back Take from Turtle" to
        "Toma de espalda desde la tortuga",
    "Chest on their back and take a seatbelt grip." to
        "Pecho sobre su espalda y toma el agarre de cinturón de seguridad.",
    "Put in the near-side hook, keeping your chest pressed to them." to
        "Mete el gancho del lado cercano, manteniendo el pecho pegado a él.",
    "Roll to your side, pulling them on top of you, and put in the second hook." to
        "Rueda de lado, tirando de él encima de ti, y mete el segundo gancho.",
    "Settle into back control with the seatbelt tight." to
        "Asiéntate en el control de espalda con el cinturón de seguridad apretado.",
    "Armbar from Knee on Belly" to
        "Palanca de brazo desde la rodilla en el vientre",
    "When they push your knee, grab that arm and pull it up." to
        "Cuando empuje tu rodilla, agarra ese brazo y tira de él hacia arriba.",
    "Step your far leg around their head." to
        "Pasa la pierna lejana alrededor de su cabeza.",
    "Sit down close to their shoulder, knees together, thumb up." to
        "Siéntate cerca de su hombro, rodillas juntas, pulgar arriba.",
    "Lie back and lift your hips slowly." to
        "Túmbate hacia atrás y sube la cadera despacio.",
    "North-South Choke" to
        "Estrangulación norte-sur",
    "Wrap your arm under their neck, their near arm trapped outside." to
        "Pasa el brazo por debajo de su cuello, con su brazo cercano atrapado por fuera.",
    "Grip your own wrist, ribs tight against their neck." to
        "Agarra tu propia muñeca, costillas pegadas a su cuello.",
    "Sprawl your hips back and drop your chest to close the choke." to
        "Estira la cadera hacia atrás y baja el pecho para cerrar la estrangulación.",
    "Hold until they tap; keep your hips heavy." to
        "Mantén hasta que palmee; deja la cadera pesada.",
    "Butterfly Hook Sweep" to
        "Barrida de gancho desde la mariposa",
    "Win an underhook on one side and control their other arm." to
        "Gana un underhook de un lado y controla su otro brazo.",
    "Fall to your side toward the arm you control, pulling them onto you." to
        "Cae de lado hacia el brazo que controlas, tirando de él encima de ti.",
    "Lift with the hook, raising their leg as you roll." to
        "Levanta con el gancho, alzando su pierna mientras ruedas.",
    "Follow through and land on top in mount." to
        "Acompaña el movimiento y termina arriba, en la montada.",
)

private fun contentRu(): Map<String, String> = mapOf(
    "Armbar from Closed Guard" to
        "Рычаг локтя из закрытого гарда",
    "Closed Guard" to
        "Закрытый гард",
    "The first submission most people learn, and still one of the most reliable from guard." to
        "Первый сабмишн, который учат почти все, и до сих пор один из самых надёжных из гарда.",
    "Break posture before you climb: a tall opponent pulls the arm out" to
        "Сломайте осанку, прежде чем забираться: выпрямленный соперник вытащит руку",
    "Angle off by putting your foot on the hip" to
        "Уйдите в угол, поставив стопу ему на бедро",
    "Pinch your knees and lift your hips, thumb pointing up" to
        "Сведите колени и поднимите таз, его большой палец смотрит вверх",
    "Crossing the feet too early and letting them stack you" to
        "Скрестить ноги слишком рано и дать себя сложить",
    "Pulling the arm across your chest instead of lifting the hips" to
        "Тянуть руку через грудь вместо того, чтобы поднимать таз",
    "Triangle Choke from Closed Guard" to
        "Треугольник из закрытого гарда",
    "When they pull the arm out of your armbar, the triangle is waiting." to
        "Когда он вытаскивает руку из рычага, его ждёт треугольник.",
    "One arm in, one arm out" to
        "Одна рука внутри, одна снаружи",
    "Cut the angle so your leg crosses the back of the neck" to
        "Срежьте угол, чтобы ваша нога легла поперёк задней стороны шеи",
    "Pull the head down before you squeeze" to
        "Притяните голову вниз, прежде чем сжимать",
    "Locking it straight on, with no angle" to
        "Закрывать треугольник прямо, без угла",
    "Leaving the trapped arm free to posture out" to
        "Оставить захваченную руку свободной, чтобы он выпрямился",
    "Scissor Sweep" to
        "Свип ножницами",
    "A gi sweep that teaches you to off-balance before you kick." to
        "Свип в ги, который учит выводить из равновесия, прежде чем бить ногой.",
    "Grip the collar and the same-side sleeve" to
        "Возьмите ворот и рукав на одной стороне",
    "Shin across the belly, knee at their chest" to
        "Голень поперёк живота, колено у его груди",
    "Pull them onto the shin, then chop the far leg" to
        "Затяните его на голень и подсеките дальнюю ногу",
    "Kicking before they are off-balance" to
        "Бить ногой, пока он ещё в равновесии",
    "Lying flat instead of on your side" to
        "Лежать плашмя, а не на боку",
    "Hip Bump Sweep" to
        "Свип толчком бедра",
    "Sit up into them when they posture, and roll into mount." to
        "Сядьте в него, когда он выпрямляется, и перекатитесь в маунт.",
    "Sit up as they post their hands" to
        "Садитесь, когда он упирается руками",
    "Post on one hand and lift the hips into their shoulder" to
        "Обопритесь на одну руку и толкните тазом в его плечо",
    "Overhook the arm so they cannot base" to
        "Захватите руку сверху, чтобы он не смог упереться",
    "Sitting up halfway and getting flattened" to
        "Сесть наполовину и оказаться прижатым",
    "Bumping without trapping the arm" to
        "Толкать тазом, не захватив руку",
    "Knee Cut Pass" to
        "Проход коленом через бедро",
    "Half Guard" to
        "Халф-гард",
    "The highest-percentage pass in modern competition, gi or no-gi." to
        "Самый результативный проход в современных соревнованиях, в ги и без.",
    "Kill the underhook battle first" to
        "Сначала выиграйте борьбу за андерхук",
    "Shoulder pressure into the jaw line" to
        "Давление плечом в линию челюсти",
    "Slice slowly; do not jump to the far side" to
        "Режьте медленно; не прыгайте на дальнюю сторону",
    "Cutting without controlling the far arm" to
        "Резать, не контролируя дальнюю руку",
    "Letting them get the underhook and come up" to
        "Дать ему взять андерхук и подняться",
    "Toreando Pass" to
        "Проход тореандо",
    "Open Guard" to
        "Открытый гард",
    "Push the legs to one side and run around them." to
        "Отбросьте ноги в сторону и обойдите их.",
    "Grip the pants at the knees" to
        "Возьмитесь за штаны у колен",
    "Throw the legs to the mat, then step wide" to
        "Бросьте ноги на ковёр и сделайте широкий шаг",
    "Land chest to chest before they turn in" to
        "Окажитесь грудь к груди, пока он не развернулся",
    "Standing too upright and getting pulled into guard" to
        "Стоять слишком прямо и быть затянутым в гард",
    "Back Escape: Shoulder Walk" to
        "Выход со спины: шаги плечами",
    "Back Control" to
        "Контроль спины",
    "Get your shoulders to the mat on the side of the bottom hook." to
        "Положите плечи на ковёр со стороны нижнего крюка.",
    "Two-on-one the choking hand first" to
        "Сначала возьмите душащую руку двумя руками",
    "Walk your shoulders toward the bottom hook" to
        "Шагайте плечами к нижнему крюку",
    "Clear the top leg and turn in" to
        "Снимите верхнюю ногу и развернитесь к нему",
    "Turning to the wrong side" to
        "Поворачиваться не в ту сторону",
    "Defending the choke with one hand" to
        "Защищаться от удушения одной рукой",
    "Elbow-Knee Escape from Mount" to
        "Выход из маунта локоть-колено",
    "Mount" to
        "Маунт",
    "Make space with frames, then shrimp your knee back inside." to
        "Создайте пространство упорами и креветкой верните колено внутрь.",
    "Frame on the hip, not the chest" to
        "Упирайтесь в бедро, а не в грудь",
    "Turn on your side and shrimp" to
        "Повернитесь на бок и сделайте креветку",
    "Recover half guard, then full guard" to
        "Верните халф-гард, затем полный гард",
    "Pushing with straight arms" to
        "Толкать прямыми руками",
    "Staying flat on your back" to
        "Лежать плашмя на спине",
    "Upa: Trap and Roll" to
        "Упа: захват и перекат",
    "The first escape from mount: trap one side, bridge, and roll them over it." to
        "Первый выход из маунта: зафиксируйте одну сторону, сделайте мост и перекатите его.",
    "Trap the wrist and the foot on the same side" to
        "Зафиксируйте запястье и стопу с одной стороны",
    "Bridge over your shoulder, toward their head" to
        "Мост через плечо, в сторону его головы",
    "Land inside their closed guard" to
        "Окажитесь в его закрытом гарде",
    "Trapping the arm but not the foot, so they post and stay on top" to
        "Зафиксировать руку, но не стопу, и он упрётся и останется сверху",
    "Americana from Mount" to
        "Американа из маунта",
    "A shoulder lock for when they push on your chest from bottom mount." to
        "Ключ на плечо, когда он снизу упирается вам в грудь.",
    "Pin the wrist beside their head, palm up" to
        "Прижмите запястье рядом с его головой, ладонью вверх",
    "Figure-four under their upper arm" to
        "Фигура четыре под его плечом",
    "Paint the hand down toward the hip, then lift the elbow" to
        "Ведите кисть вниз к бедру, затем поднимите локоть",
    "Letting the back of their hand leave the mat" to
        "Дать тыльной стороне его кисти оторваться от ковра",
    "Rear Naked Choke" to
        "Удушение сзади",
    "The highest-percentage finish in grappling." to
        "Самое результативное завершение в грэпплинге.",
    "Choking arm deep, elbow under the chin" to
        "Душащая рука глубоко, локоть под подбородком",
    "Hand to bicep, other hand behind the head" to
        "Кисть на бицепс, другая рука за голову",
    "Expand the chest; do not just squeeze the arms" to
        "Расширяйте грудь; не сжимайте только руками",
    "Choking the jaw" to
        "Душить челюсть",
    "Losing the hooks while you set it up" to
        "Потерять крюки, пока готовите приём",
    "Heel Hook from Ashi Garami" to
        "Хилхук из аши гарами",
    "Ashi Garami" to
        "Аши гарами",
    "Control the knee line first; the finish is the easy part." to
        "Сначала контролируйте линию колена; завершение — самое простое.",
    "Hide the heel in the crook of your elbow" to
        "Спрячьте пятку в сгиб локтя",
    "Pinch the knees to control the hip" to
        "Сведите колени, чтобы контролировать таз",
    "Rotate your torso, not your arms, and do it slowly" to
        "Вращайте корпус, а не руки, и делайте это медленно",
    "Cranking before the knee line is controlled" to
        "Крутить, не взяв под контроль линию колена",
    "Finishing fast in training" to
        "Быстро завершать на тренировке",
    "Double Leg Takedown" to
        "Проход в обе ноги",
    "Standing" to
        "Стойка",
    "Change levels, penetrate, and drive through." to
        "Смените уровень, проникните и продавите насквозь.",
    "Level change before the shot" to
        "Смена уровня перед проходом",
    "Head on the outside, ear to the ribs" to
        "Голова снаружи, ухо к рёбрам",
    "Drive at an angle, not straight back" to
        "Давите под углом, а не прямо назад",
    "Reaching from too far away" to
        "Проходить со слишком большой дистанции",
    "Head down and in, where the guillotine is" to
        "Голова опущена и внутри, где ждёт гильотина",
    "Berimbolo" to
        "Беримболо",
    "De La Riva Guard" to
        "Гард Де Ла Рива",
    "Invert under them from De La Riva and come up on the back." to
        "Перевернитесь под ним из Де Ла Ривы и выйдите на спину.",
    "Belt grip before you invert" to
        "Возьмите пояс, прежде чем переворачиваться",
    "Kick the DLR hook to off-balance" to
        "Толкните крюком Де Ла Ривы, чтобы вывести из равновесия",
    "Follow the hips, not the shoulders" to
        "Следуйте за тазом, а не за плечами",
    "Inverting with no grip" to
        "Переворачиваться без захвата",
    "Letting them square up while you spin" to
        "Дать ему развернуться к вам, пока вы крутитесь",
    "Kimura from Side Control" to
        "Кимура из бокового контроля",
    "Side Control" to
        "Боковой контроль",
    "Isolate the far arm when they frame on your neck." to
        "Изолируйте дальнюю руку, когда он упирается вам в шею.",
    "Figure-four grip with the wrist above the elbow" to
        "Хват фигурой четыре, запястье выше локтя",
    "Step over the head to trap the shoulder" to
        "Перешагните через голову, чтобы зафиксировать плечо",
    "Rotate toward their head" to
        "Вращайте в сторону его головы",
    "Bending the arm toward the feet" to
        "Сгибать руку в сторону ног",
    "Leaving their elbow off the mat" to
        "Оставить его локоть оторванным от ковра",
    "Single Leg X Entry" to
        "Вход в сингл-лег Х",
    "Get under their base and enter the legs." to
        "Зайдите под его опору и войдите в ноги.",
    "Elevate the leg before you enter" to
        "Поднимите ногу, прежде чем входить",
    "Outside foot on the hip, inside foot behind the knee" to
        "Внешняя стопа на бедро, внутренняя за колено",
    "Hug the leg to your chest" to
        "Прижмите ногу к груди",
    "Entering from too far away" to
        "Входить со слишком большой дистанции",
    "Letting them step over" to
        "Дать ему перешагнуть",
    "First Month on the Mat" to
        "Первый месяц на ковре",
    "Survive, then score" to
        "Выжить, потом набрать очки",
    "The four things a new white belt needs in their first month: how to get out from under someone, and two ways to get on top." to
        "Четыре вещи, которые нужны белому поясу в первый месяц: как выбраться из-под соперника и два способа оказаться сверху.",
    "Survive" to
        "Выжить",
    "Get out from bad spots without panicking." to
        "Выбираться из плохих позиций без паники.",
    "Elbow-knee escape" to
        "Выход локоть-колено",
    "Frame, turn, shrimp. Twenty a side, slowly." to
        "Упор, поворот, креветка. По двадцать в каждую сторону, медленно.",
    "Shrimping drill" to
        "Дрилл креветки",
    "Up and down the mat. Hips back, not up." to
        "Через весь ковёр и обратно. Таз назад, а не вверх.",
    "Score" to
        "Очки",
    "Two ways to end up on top." to
        "Два способа оказаться сверху.",
    "Double leg takedown" to
        "Проход в обе ноги",
    "Level change first. Partner gives light resistance." to
        "Сначала смена уровня. Партнёр слегка сопротивляется.",
    "Scissor sweep" to
        "Свип ножницами",
    "Off-balance, then chop. Alternate sides." to
        "Выведите из равновесия, потом подсеките. Чередуйте стороны.",
    "Closed Guard Fundamentals" to
        "Основы закрытого гарда",
    "The three attacks every white belt needs" to
        "Три атаки, которые нужны каждому белому поясу",
    "Posture control, then the armbar, triangle and sweep trio that shares one setup. Drill these until they are reflexes." to
        "Контроль осанки, а затем тройка — рычаг, треугольник и свип — из одной подготовки. Отрабатывайте до автоматизма.",
    "Controlling the posture" to
        "Контроль осанки",
    "Nothing works until they cannot sit up." to
        "Ничего не сработает, пока он может сесть.",
    "Breaking the posture" to
        "Ломаем осанку",
    "Heels down, knees pinched. Break the posture before you touch a grip." to
        "Пятки вниз, колени сжаты. Сломайте осанку, прежде чем брать захваты.",
    "Grip fighting from closed guard" to
        "Борьба за захваты из закрытого гарда",
    "Strip their grips, then take your own: collar and sleeve." to
        "Сбейте его захваты, затем возьмите свои: ворот и рукав.",
    "The attack trio" to
        "Тройка атак",
    "One setup, three finishes." to
        "Одна подготовка, три завершения.",
    "Armbar" to
        "Рычаг локтя",
    "Foot on the hip to angle off. Ten a side." to
        "Стопа на бедро, чтобы уйти в угол. По десять в каждую сторону.",
    "Triangle" to
        "Треугольник",
    "From the failed armbar: they pull the arm, you shoot the leg." to
        "Из неудачного рычага: он тянет руку, вы закидываете ногу.",
    "Hip bump sweep" to
        "Свип толчком бедра",
    "When they posture up, sit up into them." to
        "Когда он выпрямляется, садитесь в него.",
    "Leg Lock System" to
        "Система ключей на ноги",
    "Entries, control, and safe finishes" to
        "Входы, контроль и безопасные завершения",
    "A no-gi leg lock game built around control of the knee line. For experienced grapplers." to
        "Игра ключами на ноги без ги, построенная на контроле линии колена. Для опытных борцов.",
    "Entries" to
        "Входы",
    "Get to the legs." to
        "Добраться до ног.",
    "Single leg X entry" to
        "Вход в сингл-лег Х",
    "Elevate first." to
        "Сначала поднимите.",
    "Ashi garami control" to
        "Контроль аши гарами",
    "Hold the position through their escapes." to
        "Удерживайте позицию, пока он пытается выйти.",
    "Finishing" to
        "Завершение",
    "Slowly, always." to
        "Медленно, всегда.",
    "Heel hook mechanics" to
        "Механика хилхука",
    "Tap early, finish slowly." to
        "Стучите рано, завершайте медленно.",
    "Dawn fundamentals" to
        "Утренние основы",
    "Competition no-gi" to
        "Соревновательный но-ги",
    "Evening gi class" to
        "Вечернее занятие в ги",
    "Saturday open mat" to
        "Открытый ковёр в субботу",
    "Sunday open mat" to
        "Открытый ковёр в воскресенье",
    "Twenty a side before every class this week." to
        "По двадцать в каждую сторону перед каждым занятием на этой неделе.",
    "Work through this before the beginners' class." to
        "Пройдите это до занятия для новичков.",
    "You on your back with your legs locked around their waist. Break their posture before you attack." to
        "Вы на спине, ноги замкнуты у него на поясе. Сломайте осанку, прежде чем атаковать.",
    "Sitting on their hips, knees tight to their ribs. Ride the bridge; keep your weight low." to
        "Сидя на его бёдрах, колени плотно к рёбрам. Гасите мост, держите вес низко.",
    "Chest to chest across them, knees tight to their hip. Crossface and underhook stop the shrimp." to
        "Грудь к груди поперёк него, колени плотно к бедру. Кроссфейс и андерхук не дают сделать креветку.",
    "Behind them with the seatbelt and both hooks in. The strongest position in the sport." to
        "За спиной с хватом «ремень безопасности» и обоими крюками. Самая сильная позиция в этом спорте.",
    "One of their legs trapped between yours. Get the underhook and come up on your side." to
        "Одна его нога зажата между вашими. Возьмите андерхук и поднимитесь на бок.",
    "Control one arm at the wrist and pin it to your chest, then put your foot on their hip on the same side." to
        "Контролируйте одну руку за запястье и прижмите к груди, затем поставьте стопу ему на бедро с той же стороны.",
    "Shrimp out to that side to get an angle, then swing your other leg over their head." to
        "Сделайте креветку в эту сторону, чтобы получить угол, и перекиньте другую ногу через его голову.",
    "Squeeze your knees together, keep their thumb pointing up, and lift your hips slowly." to
        "Сожмите колени, держите его большой палец вверх и медленно поднимите таз.",
    "Push one of their arms back to their hip and shoot the leg on that side over their shoulder." to
        "Оттолкните одну его руку к бедру и закиньте ногу с этой стороны через его плечо.",
    "Pull their head down and lock your ankle behind your other knee." to
        "Притяните его голову вниз и заприте лодыжку под другим коленом.",
    "Angle your hips off to the side of the trapped arm." to
        "Уведите таз в сторону захваченной руки.",
    "Pull the head down and squeeze your knees together to finish." to
        "Притяните голову вниз и сожмите колени, чтобы завершить.",
    "As they posture up, open your guard, sit up and post one hand behind you." to
        "Когда он выпрямляется, раскройте гард, сядьте и упритесь одной рукой сзади.",
    "Reach your other arm over their shoulder to trap the arm on that side." to
        "Заведите другую руку через его плечо, чтобы зафиксировать руку с этой стороны.",
    "Bump your hips up and into them, rolling them over the trapped side." to
        "Толкните тазом вверх и в него, перекатывая его через захваченную сторону.",
    "Come up into mount." to
        "Выйдите в маунт.",
    "Grip collar and sleeve, then open your guard and shrimp to an angle." to
        "Возьмите ворот и рукав, раскройте гард и креветкой уйдите в угол.",
    "Bring your top shin across their stomach and drop your bottom leg to the mat behind their knee." to
        "Положите верхнюю голень поперёк его живота, а нижнюю ногу опустите на ковёр за его коленом.",
    "Pull them onto your shin, then chop with the bottom leg as the top leg kicks, like scissors." to
        "Затяните его на голень и подсеките нижней ногой, пока верхняя толкает, как ножницы.",
    "Follow them over into mount." to
        "Следуйте за ним в маунт.",
    "Frame both hands on their hips, elbows pinned tight to your own ribs." to
        "Упритесь обеими руками в его бёдра, локти плотно к своим рёбрам.",
    "Bridge once to lift their weight, then shrimp your hips out to one side." to
        "Сделайте мост, чтобы снять его вес, затем креветкой уведите таз в сторону.",
    "Slide the bottom knee through the space and wedge it against their thigh." to
        "Протащите нижнее колено в пространство и упритесь им в его бедро.",
    "Recover half guard, then repeat on the other side for full guard." to
        "Верните халф-гард, затем повторите с другой стороны, чтобы закрыть гард.",
    "Trap their wrist and pin it to your chest; trap their foot on that same side with your own foot." to
        "Прижмите его запястье к своей груди; заблокируйте его стопу с той же стороны своей стопой.",
    "Plant both feet and bridge explosively over your shoulder: hips up and toward their head." to
        "Упритесь обеими стопами и сделайте взрывной мост через плечо: таз вверх и в сторону его головы.",
    "Follow them over the trapped side and land inside their closed guard." to
        "Следуйте за ним через захваченную сторону и окажитесь в его закрытом гарде.",
    "Pin one of their wrists to the mat beside their head, elbow bent, palm up." to
        "Прижмите его запястье к ковру рядом с головой, локоть согнут, ладонь вверх.",
    "Slide your other hand under their upper arm and grip your own wrist: the figure-four." to
        "Заведите другую руку под его плечо и возьмитесь за своё запястье: фигура четыре.",
    "Keep their hand pinned to the mat and slide it down toward their hip." to
        "Держите его кисть прижатой к ковру и ведите её вниз к его бедру.",
    "Lift their elbow slightly to finish." to
        "Слегка поднимите его локоть, чтобы завершить.",
    "Grab their far wrist and put a figure-four on it, your other arm going under their upper arm." to
        "Возьмите его дальнее запястье и наложите фигуру четыре, другой рукой проходя под его плечом.",
    "Step your near leg over their head, or tight against it, to stop them rolling." to
        "Перешагните ближней ногой через его голову или плотно прижмите её, чтобы он не перекатился.",
    "Lift their arm away from their body, keeping the elbow bent." to
        "Отведите его руку от корпуса, держа локоть согнутым.",
    "Rotate their hand behind their back to finish." to
        "Заведите его кисть за спину, чтобы завершить.",
    "From the seatbelt, slide your choking arm under their chin until the crook of your elbow is at their throat." to
        "Из «ремня безопасности» заведите душащую руку под подбородок, пока сгиб локтя не окажется у горла.",
    "Grip your other biceps, and put that hand on the back of their head." to
        "Возьмитесь за свой второй бицепс и положите эту руку ему на затылок.",
    "Keep your head tight beside theirs and bring your elbows together." to
        "Держите голову плотно рядом с его головой и сведите локти.",
    "Expand your chest to finish. Don't just squeeze your arms." to
        "Расширьте грудь, чтобы завершить. Не сжимайте только руками.",
    "Win the crossface or the underhook on their far side first." to
        "Сначала выиграйте кроссфейс или андерхук с дальней стороны.",
    "Slide your near knee diagonally across their thigh toward the mat on the far side." to
        "Проведите ближнее колено по диагонали через его бедро к ковру с дальней стороны.",
    "Keep your other leg back and wide for base, with your weight on your knee and chest." to
        "Отставьте другую ногу назад и широко для опоры, вес на колене и груди.",
    "Cut all the way through, clear your trailing leg, and settle into side control." to
        "Прорежьте до конца, освободите заднюю ногу и закрепитесь в боковом контроле.",
    // Drills added with every position animated.
    "On your back, feet on their hips and grips on their sleeves. Keep your knees between you and them." to
        "На спине, стопы на его бёдрах, захваты за рукава. Держите колени между собой и соперником.",
    "Butterfly Guard" to
        "Баттерфляй-гард",
    "Seated, both feet hooked inside their thighs, chest up. Underhook, then lift with a hook." to
        "Сидя, обе стопы зацеплены изнутри за его бёдра, грудь вверх. Возьмите андерхук и поднимайте крюком.",
    "De La Riva" to
        "Де Ла Рива",
    "Your leg hooks around their lead leg from outside, the other foot on their hip. Grip the ankle and a sleeve." to
        "Ваша нога обвивает его переднюю ногу снаружи, другая стопа на его бедре. Захватите лодыжку и рукав.",
    "Knee on Belly" to
        "Колено на животе",
    "Shin across their stomach, far leg posted wide, hips up. Grip the collar and the far hip." to
        "Голень поперёк его живота, дальняя нога широко в упоре, таз высоко. Захватите воротник и дальнее бедро.",
    "North-South" to
        "Север-юг",
    "Chest on their chest, head to their hips, your knees down by their head. Arms in, hips low." to
        "Грудь на его груди, голова к его бёдрам, колени на ковре у его головы. Руки внутри, таз низко.",
    "Turtle" to
        "Черепаха",
    "They are on knees and elbows; you are on their back, chest down, arms around them. Get the seatbelt first." to
        "Он на коленях и локтях; вы на его спине, грудью вниз, руки вокруг него. Сначала возьмите захват «ремень безопасности».",
    "Both standing in a collar tie, knees bent, heads up. Hand fight for inside position before you shoot." to
        "Оба стоят в захвате за шею, колени согнуты, головы подняты. Боритесь за внутреннюю позицию рук, прежде чем проходить.",
    "Kimura from Closed Guard" to
        "Кимура из закрытого гарда",
    "When they post a hand on the mat, grab that wrist with your same-side hand." to
        "Когда он упирается рукой в ковёр, захватите это запястье одноимённой рукой.",
    "Sit up, reach over their shoulder and grab your own wrist: the figure-four." to
        "Сядьте, заведите руку через его плечо и захватите своё запястье: «четвёрка».",
    "Fall back to your side, open your guard and shrimp out for an angle." to
        "Откиньтесь на бок, раскройте гард и сделайте выход бедром, чтобы получить угол.",
    "Rotate their hand behind their back, slowly, until they tap." to
        "Медленно заводите его кисть за спину, пока он не сдастся.",
    "Guillotine from Closed Guard" to
        "Гильотина из закрытого гарда",
    "When their head drops forward, wrap your arm around the neck, forearm under the throat." to
        "Когда его голова опускается вперёд, обхватите шею рукой, предплечье под горлом.",
    "Grip your own wrist and keep their head tight to your chest." to
        "Захватите своё запястье и плотно прижмите его голову к груди.",
    "Close your guard high on their back." to
        "Закройте гард высоко у него на спине.",
    "Arch back and pull your forearm up into their neck." to
        "Прогнитесь назад и тяните предплечье вверх в его шею.",
    "Flower Sweep" to
        "Свип маятником",
    "Control one arm at the sleeve so they can't post with it." to
        "Контролируйте одну руку за рукав, чтобы он не мог на неё опереться.",
    "Reach your other arm under their opposite leg and hook it." to
        "Заведите другую руку под его противоположную ногу и зацепите её.",
    "Open your guard and swing one leg high like a pendulum." to
        "Раскройте гард и махните одной ногой высоко, как маятником.",
    "Chop them over toward the trapped arm and come up in mount." to
        "Опрокиньте его в сторону захваченной руки и выйдите в маунт.",
    "Armbar from Mount" to
        "Рычаг локтя из маунта",
    "From high mount, trap one arm against your chest with both arms." to
        "Из высокого маунта прижмите одну его руку к груди обеими руками.",
    "Post on their chest and swing your leg over their head, sitting close to the shoulder." to
        "Обопритесь на его грудь и перенесите ногу через голову, садясь вплотную к плечу.",
    "Knees together, their thumb up, and lie back." to
        "Колени вместе, его большой палец вверх, и ложитесь на спину.",
    "Lift your hips slowly until they tap." to
        "Медленно поднимайте таз, пока он не сдастся.",
    "Americana from Side Control" to
        "Американа из бокового контроля",
    "Pin their far wrist to the mat beside their head, elbow bent, palm up." to
        "Прижмите его дальнее запястье к ковру у головы, локоть согнут, ладонь вверх.",
    "Slide your other hand under their upper arm and grip your own wrist." to
        "Проведите другую руку под его плечо и захватите своё запястье.",
    "Keep your chest heavy so they can't turn into you." to
        "Давите грудью, чтобы он не мог развернуться к вам.",
    "Paint their hand toward their hip and lift the elbow, slowly." to
        "Ведите его кисть по ковру к бедру и медленно поднимайте локоть.",
    "Side Control: Frame and Shrimp" to
        "Боковой контроль: рамка и выход бедром",
    "Build frames: forearm across their neck, other hand on their near hip." to
        "Постройте рамки: предплечье поперёк его шеи, другая рука на ближнем бедре.",
    "Bridge into them to open a sliver of space." to
        "Сделайте мост в него, чтобы открыть немного пространства.",
    "Shrimp your hips away and bring your near knee into the gap." to
        "Уведите таз выходом бедром и заведите ближнее колено в зазор.",
    "Get the knee shield in and recover your guard." to
        "Поставьте колено щитом и восстановите гард.",
    "Bow and Arrow Choke" to
        "Удушение «лук и стрела»",
    "From the back, feed your top hand deep into their far collar." to
        "Со спины глубоко заведите верхнюю руку в его дальний воротник.",
    "Let one hook go and grab their near pant leg at the knee." to
        "Снимите один крюк и захватите его ближнюю штанину у колена.",
    "Turn onto your side and swing your freed leg over their near hip." to
        "Повернитесь на бок и перенесите освободившуюся ногу через его ближнее бедро.",
    "Pull the collar and the leg in opposite directions to finish." to
        "Тяните воротник и ногу в противоположные стороны, чтобы завершить.",
    "Old School Sweep" to
        "Свип «старая школа»",
    "Win the deep underhook and come up onto your side." to
        "Выиграйте глубокий андерхук и поднимитесь на бок.",
    "Reach under and grab the ankle of the leg trapped between yours." to
        "Заведите руку снизу и захватите лодыжку ноги, зажатой между вашими.",
    "Drive forward with your underhook and head; they can't post the trapped leg." to
        "Давите вперёд андерхуком и головой: на захваченную ногу он опереться не может.",
    "They tip over: come up on top." to
        "Он падает: выходите наверх.",
    "Close the distance and change levels by bending your knees." to
        "Сократите дистанцию и смените уровень, согнув колени.",
    "Take a deep step between their feet, knee down near their front foot." to
        "Сделайте глубокий шаг между его стоп, колено на ковёр у его передней ноги.",
    "Wrap both legs behind the knees, head tight to their side." to
        "Обхватите обе ноги под коленями, голова плотно сбоку у его корпуса.",
    "Drive through them, turning the corner, and land on top." to
        "Продавите его, уходя в сторону, и приземлитесь сверху.",
    "Osoto Gari" to
        "О-сото-гари",
    "Grip sleeve and collar and push their weight back onto one heel." to
        "Захватите рукав и воротник и перенесите его вес назад на одну пятку.",
    "Step your support foot beside their foot, chest to chest." to
        "Поставьте опорную ногу рядом с его стопой, грудь к груди.",
    "Swing your leg past theirs and reap it backward, thigh against thigh." to
        "Пронесите ногу мимо его ноги и подсеките её назад, бедро к бедру.",
    "They fall onto their back; keep your balance and hold the grips." to
        "Он падает на спину; сохраните равновесие и удержите захваты.",
    "Tripod Sweep" to
        "Свип «тренога»",
    "Grab the heel of one of their legs." to
        "Захватите пятку одной из его ног.",
    "Hook your foot behind that same ankle so it can't step back." to
        "Зацепите стопой эту же лодыжку сзади, чтобы он не смог отступить.",
    "Push their other hip with your free foot, straightening your leg." to
        "Толкните свободной стопой его другое бедро, выпрямляя ногу.",
    "As they fall back, come up on top." to
        "Когда он падает назад, выходите наверх.",
    "Grip both their legs at the knees." to
        "Захватите обе его ноги у коленей.",
    "Push the legs to one side and pin them to the mat." to
        "Отведите ноги в одну сторону и прижмите их к ковру.",
    "Circle around to the other side, staying low." to
        "Обойдите на другую сторону, оставаясь низко.",
    "Settle into side control, chest down, before you let go." to
        "Закрепитесь в боковом контроле, грудью вниз, прежде чем отпустить.",
    "Back Take from Turtle" to
        "Взятие спины из черепахи",
    "Chest on their back and take a seatbelt grip." to
        "Грудь на его спине, возьмите захват «ремень безопасности».",
    "Put in the near-side hook, keeping your chest pressed to them." to
        "Поставьте ближний крюк, держа грудь прижатой к нему.",
    "Roll to your side, pulling them on top of you, and put in the second hook." to
        "Перекатитесь на бок, затягивая его на себя, и поставьте второй крюк.",
    "Settle into back control with the seatbelt tight." to
        "Закрепитесь в контроле спины с плотным «ремнём безопасности».",
    "Armbar from Knee on Belly" to
        "Рычаг локтя из положения колено на животе",
    "When they push your knee, grab that arm and pull it up." to
        "Когда он толкает ваше колено, захватите эту руку и потяните вверх.",
    "Step your far leg around their head." to
        "Перешагните дальней ногой вокруг его головы.",
    "Sit down close to their shoulder, knees together, thumb up." to
        "Сядьте вплотную к его плечу, колени вместе, большой палец вверх.",
    "Lie back and lift your hips slowly." to
        "Ложитесь на спину и медленно поднимайте таз.",
    "North-South Choke" to
        "Удушение север-юг",
    "Wrap your arm under their neck, their near arm trapped outside." to
        "Заведите руку под его шею, его ближняя рука зажата снаружи.",
    "Grip your own wrist, ribs tight against their neck." to
        "Захватите своё запястье, рёбра плотно к его шее.",
    "Sprawl your hips back and drop your chest to close the choke." to
        "Отведите таз назад в справл и опустите грудь, чтобы затянуть удушение.",
    "Hold until they tap; keep your hips heavy." to
        "Держите, пока он не сдастся; таз тяжёлый.",
    "Butterfly Hook Sweep" to
        "Свип крюком из баттерфляя",
    "Win an underhook on one side and control their other arm." to
        "Выиграйте андерхук с одной стороны и контролируйте его другую руку.",
    "Fall to your side toward the arm you control, pulling them onto you." to
        "Падайте на бок в сторону контролируемой руки, затягивая его на себя.",
    "Lift with the hook, raising their leg as you roll." to
        "Поднимайте крюком его ногу, перекатываясь.",
    "Follow through and land on top in mount." to
        "Доведите движение и окажитесь сверху в маунте.",
)

private fun contentHe(): Map<String, String> = mapOf(
    "Armbar from Closed Guard" to
        "בריח מרפק מגארד סגור",
    "Closed Guard" to
        "גארד סגור",
    "The first submission most people learn, and still one of the most reliable from guard." to
        "הסאבמישן הראשון שכמעט כולם לומדים, ועדיין אחד האמינים ביותר מהגארד.",
    "Break posture before you climb: a tall opponent pulls the arm out" to
        "שברו את היציבה לפני שאתם מטפסים: יריב זקוף ישלוף את היד",
    "Angle off by putting your foot on the hip" to
        "צאו לזווית עם כף הרגל על האגן שלו",
    "Pinch your knees and lift your hips, thumb pointing up" to
        "הצמידו ברכיים והרימו את האגן, האגודל שלו מופנה למעלה",
    "Crossing the feet too early and letting them stack you" to
        "להצליב רגליים מוקדם מדי ולתת לו לקפל אתכם",
    "Pulling the arm across your chest instead of lifting the hips" to
        "למשוך את היד על החזה במקום להרים את האגן",
    "Triangle Choke from Closed Guard" to
        "משולש מגארד סגור",
    "When they pull the arm out of your armbar, the triangle is waiting." to
        "כשהוא שולף את היד מבריח המרפק, המשולש כבר מחכה.",
    "One arm in, one arm out" to
        "יד אחת בפנים, יד אחת בחוץ",
    "Cut the angle so your leg crosses the back of the neck" to
        "חתכו זווית כך שהרגל שלכם תעבור מאחורי העורף",
    "Pull the head down before you squeeze" to
        "משכו את הראש למטה לפני שאתם לוחצים",
    "Locking it straight on, with no angle" to
        "לנעול ישר מולו, בלי זווית",
    "Leaving the trapped arm free to posture out" to
        "להשאיר את היד הלכודה חופשית כדי שיזדקף ויצא",
    "Scissor Sweep" to
        "סוויפ מספריים",
    "A gi sweep that teaches you to off-balance before you kick." to
        "סוויפ בגי שמלמד להוציא משיווי משקל לפני שבועטים.",
    "Grip the collar and the same-side sleeve" to
        "אחזו בצווארון ובשרוול מאותו צד",
    "Shin across the belly, knee at their chest" to
        "שוק לרוחב הבטן, ברך מול החזה שלו",
    "Pull them onto the shin, then chop the far leg" to
        "משכו אותו על השוק וקצרו את הרגל הרחוקה",
    "Kicking before they are off-balance" to
        "לבעוט לפני שהוא יצא משיווי משקל",
    "Lying flat instead of on your side" to
        "לשכב שטוח במקום על הצד",
    "Hip Bump Sweep" to
        "סוויפ דחיפת אגן",
    "Sit up into them when they posture, and roll into mount." to
        "התיישבו לתוכו כשהוא מזדקף והתגלגלו למאונט.",
    "Sit up as they post their hands" to
        "התיישבו כשהוא נשען על הידיים",
    "Post on one hand and lift the hips into their shoulder" to
        "השענו על יד אחת והרימו את האגן לתוך הכתף שלו",
    "Overhook the arm so they cannot base" to
        "לכדו את היד מלמעלה כדי שלא יוכל להישען",
    "Sitting up halfway and getting flattened" to
        "להתיישב רק חצי ולהישטח",
    "Bumping without trapping the arm" to
        "לדחוף באגן בלי ללכוד את היד",
    "Knee Cut Pass" to
        "מעבר חיתוך ברך",
    "Half Guard" to
        "חצי גארד",
    "The highest-percentage pass in modern competition, gi or no-gi." to
        "המעבר האפקטיבי ביותר בתחרויות של היום, עם גי ובלי.",
    "Kill the underhook battle first" to
        "נצחו קודם במאבק על האנדרהוק",
    "Shoulder pressure into the jaw line" to
        "לחץ כתף לקו הלסת",
    "Slice slowly; do not jump to the far side" to
        "חתכו לאט; אל תקפצו לצד הרחוק",
    "Cutting without controlling the far arm" to
        "לחתוך בלי לשלוט ביד הרחוקה",
    "Letting them get the underhook and come up" to
        "לתת לו לקחת אנדרהוק ולקום",
    "Toreando Pass" to
        "מעבר טוריאנדו",
    "Open Guard" to
        "גארד פתוח",
    "Push the legs to one side and run around them." to
        "הדפו את הרגליים לצד אחד ורוצו סביבן.",
    "Grip the pants at the knees" to
        "אחזו במכנסיים בגובה הברכיים",
    "Throw the legs to the mat, then step wide" to
        "זרקו את הרגליים למזרן וצעדו רחב",
    "Land chest to chest before they turn in" to
        "הגיעו חזה מול חזה לפני שהוא מסתובב פנימה",
    "Standing too upright and getting pulled into guard" to
        "לעמוד זקוף מדי ולהימשך לגארד",
    "Back Escape: Shoulder Walk" to
        "בריחה מהגב: הליכת כתפיים",
    "Back Control" to
        "שליטה בגב",
    "Get your shoulders to the mat on the side of the bottom hook." to
        "הורידו את הכתפיים למזרן בצד של ההוק התחתון.",
    "Two-on-one the choking hand first" to
        "קודם תפסו בשתי ידיים את היד החונקת",
    "Walk your shoulders toward the bottom hook" to
        "לכו עם הכתפיים לכיוון ההוק התחתון",
    "Clear the top leg and turn in" to
        "פנו את הרגל העליונה והסתובבו פנימה",
    "Turning to the wrong side" to
        "להסתובב לצד הלא נכון",
    "Defending the choke with one hand" to
        "להגן על החניקה ביד אחת",
    "Elbow-Knee Escape from Mount" to
        "בריחת מרפק-ברך ממאונט",
    "Mount" to
        "מאונט",
    "Make space with frames, then shrimp your knee back inside." to
        "צרו מרחב עם מסגרות, ושרימפ כדי להחזיר את הברך פנימה.",
    "Frame on the hip, not the chest" to
        "מסגרת על האגן, לא על החזה",
    "Turn on your side and shrimp" to
        "הסתובבו על הצד ועשו שרימפ",
    "Recover half guard, then full guard" to
        "חזרו לחצי גארד ואז לגארד מלא",
    "Pushing with straight arms" to
        "לדחוף בידיים ישרות",
    "Staying flat on your back" to
        "להישאר שטוחים על הגב",
    "Upa: Trap and Roll" to
        "אופה: ללכוד ולהתגלגל",
    "The first escape from mount: trap one side, bridge, and roll them over it." to
        "הבריחה הראשונה ממאונט: לוכדים צד אחד, עושים גשר ומגלגלים אותו מעליו.",
    "Trap the wrist and the foot on the same side" to
        "לכדו את פרק היד ואת כף הרגל מאותו צד",
    "Bridge over your shoulder, toward their head" to
        "גשר מעל הכתף, לכיוון הראש שלו",
    "Land inside their closed guard" to
        "נחתו בתוך הגארד הסגור שלו",
    "Trapping the arm but not the foot, so they post and stay on top" to
        "ללכוד את היד אבל לא את הרגל, והוא נשען ונשאר למעלה",
    "Americana from Mount" to
        "אמריקנה ממאונט",
    "A shoulder lock for when they push on your chest from bottom mount." to
        "נעילת כתף למקרה שהוא דוחף את החזה שלכם מתחת למאונט.",
    "Pin the wrist beside their head, palm up" to
        "הצמידו את פרק היד ליד הראש שלו, כף היד למעלה",
    "Figure-four under their upper arm" to
        "פיגורה ארבע מתחת לזרוע שלו",
    "Paint the hand down toward the hip, then lift the elbow" to
        "גררו את היד לכיוון האגן ואז הרימו את המרפק",
    "Letting the back of their hand leave the mat" to
        "לתת לגב כף היד שלו להתרומם מהמזרן",
    "Rear Naked Choke" to
        "חניקה אחורית",
    "The highest-percentage finish in grappling." to
        "הסיום האפקטיבי ביותר בגראפלינג.",
    "Choking arm deep, elbow under the chin" to
        "היד החונקת עמוק, מרפק מתחת לסנטר",
    "Hand to bicep, other hand behind the head" to
        "כף יד על הבייספס, היד השנייה מאחורי הראש",
    "Expand the chest; do not just squeeze the arms" to
        "הרחיבו את החזה; אל תלחצו רק עם הידיים",
    "Choking the jaw" to
        "לחנוק את הלסת",
    "Losing the hooks while you set it up" to
        "לאבד את ההוקים בזמן ההכנה",
    "Heel Hook from Ashi Garami" to
        "הילהוק מאשי גרמי",
    "Ashi Garami" to
        "אשי גרמי",
    "Control the knee line first; the finish is the easy part." to
        "שלטו קודם בקו הברך; הסיום הוא החלק הקל.",
    "Hide the heel in the crook of your elbow" to
        "החביאו את העקב בקפל המרפק",
    "Pinch the knees to control the hip" to
        "הצמידו ברכיים כדי לשלוט באגן",
    "Rotate your torso, not your arms, and do it slowly" to
        "סובבו את הגו, לא את הידיים, ולאט",
    "Cranking before the knee line is controlled" to
        "לסובב לפני שקו הברך בשליטה",
    "Finishing fast in training" to
        "לסיים מהר באימון",
    "Double Leg Takedown" to
        "הפלת שתי רגליים",
    "Standing" to
        "עמידה",
    "Change levels, penetrate, and drive through." to
        "הנמיכו, חדרו ודחפו עד הסוף.",
    "Level change before the shot" to
        "הנמכה לפני הכניסה",
    "Head on the outside, ear to the ribs" to
        "ראש בחוץ, אוזן לצלעות",
    "Drive at an angle, not straight back" to
        "דחפו באלכסון, לא ישר אחורה",
    "Reaching from too far away" to
        "לנסות מרחוק מדי",
    "Head down and in, where the guillotine is" to
        "ראש נמוך ופנימה, איפה שמחכה הגיליוטינה",
    "Berimbolo" to
        "ברימבולו",
    "De La Riva Guard" to
        "גארד דה לה ריבה",
    "Invert under them from De La Riva and come up on the back." to
        "התהפכו מתחתיו מדה לה ריבה ועלו לגב.",
    "Belt grip before you invert" to
        "אחיזה בחגורה לפני שמתהפכים",
    "Kick the DLR hook to off-balance" to
        "בעטו עם ההוק של דה לה ריבה כדי להוציא משיווי משקל",
    "Follow the hips, not the shoulders" to
        "עקבו אחרי האגן, לא אחרי הכתפיים",
    "Inverting with no grip" to
        "להתהפך בלי אחיזה",
    "Letting them square up while you spin" to
        "לתת לו להתיישר מולכם בזמן שאתם מסתובבים",
    "Kimura from Side Control" to
        "קימורה משליטת צד",
    "Side Control" to
        "שליטת צד",
    "Isolate the far arm when they frame on your neck." to
        "בודדו את היד הרחוקה כשהוא נשען על הצוואר שלכם.",
    "Figure-four grip with the wrist above the elbow" to
        "אחיזת פיגורה ארבע, פרק היד מעל המרפק",
    "Step over the head to trap the shoulder" to
        "צעדו מעל הראש כדי ללכוד את הכתף",
    "Rotate toward their head" to
        "סובבו לכיוון הראש שלו",
    "Bending the arm toward the feet" to
        "לכופף את היד לכיוון הרגליים",
    "Leaving their elbow off the mat" to
        "להשאיר את המרפק שלו באוויר",
    "Single Leg X Entry" to
        "כניסה לסינגל לג X",
    "Get under their base and enter the legs." to
        "היכנסו מתחת לבסיס שלו ותיכנסו לרגליים.",
    "Elevate the leg before you enter" to
        "הרימו את הרגל לפני הכניסה",
    "Outside foot on the hip, inside foot behind the knee" to
        "רגל חיצונית על האגן, רגל פנימית מאחורי הברך",
    "Hug the leg to your chest" to
        "חבקו את הרגל לחזה",
    "Entering from too far away" to
        "להיכנס מרחוק מדי",
    "Letting them step over" to
        "לתת לו לצעוד מעל",
    "First Month on the Mat" to
        "החודש הראשון על המזרן",
    "Survive, then score" to
        "לשרוד, ואז לצבור נקודות",
    "The four things a new white belt needs in their first month: how to get out from under someone, and two ways to get on top." to
        "ארבעת הדברים שחגורה לבנה צריכה בחודש הראשון: איך לצאת מלמטה, ושתי דרכים להגיע למעלה.",
    "Survive" to
        "לשרוד",
    "Get out from bad spots without panicking." to
        "לצאת ממקומות רעים בלי להיבהל.",
    "Elbow-knee escape" to
        "בריחת מרפק-ברך",
    "Frame, turn, shrimp. Twenty a side, slowly." to
        "מסגרת, סיבוב, שרימפ. עשרים לכל צד, לאט.",
    "Shrimping drill" to
        "דריל שרימפ",
    "Up and down the mat. Hips back, not up." to
        "לאורך המזרן הלוך וחזור. אגן אחורה, לא למעלה.",
    "Score" to
        "נקודות",
    "Two ways to end up on top." to
        "שתי דרכים לסיים למעלה.",
    "Double leg takedown" to
        "הפלת שתי רגליים",
    "Level change first. Partner gives light resistance." to
        "קודם הנמכה. השותף נותן התנגדות קלה.",
    "Scissor sweep" to
        "סוויפ מספריים",
    "Off-balance, then chop. Alternate sides." to
        "הוציאו משיווי משקל ואז קצרו. החליפו צדדים.",
    "Closed Guard Fundamentals" to
        "יסודות הגארד הסגור",
    "The three attacks every white belt needs" to
        "שלוש ההתקפות שכל חגורה לבנה צריכה",
    "Posture control, then the armbar, triangle and sweep trio that shares one setup. Drill these until they are reflexes." to
        "שליטה ביציבה, ואז השלישייה של בריח מרפק, משולש וסוויפ מאותה הכנה. תרגלו עד שזה יהיה רפלקס.",
    "Controlling the posture" to
        "שליטה ביציבה",
    "Nothing works until they cannot sit up." to
        "שום דבר לא עובד כל עוד הוא יכול להתיישב.",
    "Breaking the posture" to
        "שבירת היציבה",
    "Heels down, knees pinched. Break the posture before you touch a grip." to
        "עקבים למטה, ברכיים צמודות. שברו את היציבה לפני שאתם נוגעים באחיזה.",
    "Grip fighting from closed guard" to
        "קרב אחיזות מגארד סגור",
    "Strip their grips, then take your own: collar and sleeve." to
        "נטרלו את האחיזות שלו ואז קחו את שלכם: צווארון ושרוול.",
    "The attack trio" to
        "שלישיית ההתקפות",
    "One setup, three finishes." to
        "הכנה אחת, שלושה סיומים.",
    "Armbar" to
        "בריח מרפק",
    "Foot on the hip to angle off. Ten a side." to
        "כף רגל על האגן כדי לצאת לזווית. עשר לכל צד.",
    "Triangle" to
        "משולש",
    "From the failed armbar: they pull the arm, you shoot the leg." to
        "מבריח המרפק שלא הצליח: הוא מושך את היד, אתם זורקים את הרגל.",
    "Hip bump sweep" to
        "סוויפ דחיפת אגן",
    "When they posture up, sit up into them." to
        "כשהוא מזדקף, התיישבו לתוכו.",
    "Leg Lock System" to
        "שיטת נעילות רגליים",
    "Entries, control, and safe finishes" to
        "כניסות, שליטה וסיומים בטוחים",
    "A no-gi leg lock game built around control of the knee line. For experienced grapplers." to
        "משחק נעילות רגליים בנו-גי, שבנוי סביב שליטה בקו הברך. למתאמנים מנוסים.",
    "Entries" to
        "כניסות",
    "Get to the legs." to
        "להגיע לרגליים.",
    "Single leg X entry" to
        "כניסה לסינגל לג X",
    "Elevate first." to
        "קודם להרים.",
    "Ashi garami control" to
        "שליטה באשי גרמי",
    "Hold the position through their escapes." to
        "החזיקו את העמדה בזמן שהוא מנסה לברוח.",
    "Finishing" to
        "סיום",
    "Slowly, always." to
        "לאט, תמיד.",
    "Heel hook mechanics" to
        "מכניקת ההילהוק",
    "Tap early, finish slowly." to
        "טפחו מוקדם, סיימו לאט.",
    "Dawn fundamentals" to
        "יסודות עם שחר",
    "Competition no-gi" to
        "נו-גי תחרותי",
    "Evening gi class" to
        "שיעור גי ערב",
    "Saturday open mat" to
        "אופן מאט שבת",
    "Sunday open mat" to
        "אופן מאט ראשון",
    "Twenty a side before every class this week." to
        "עשרים לכל צד לפני כל שיעור השבוע.",
    "Work through this before the beginners' class." to
        "עברו על זה לפני שיעור המתחילים.",
    "You on your back with your legs locked around their waist. Break their posture before you attack." to
        "אתם על הגב עם הרגליים נעולות סביב המותניים שלו. שברו את היציבה לפני שתוקפים.",
    "Sitting on their hips, knees tight to their ribs. Ride the bridge; keep your weight low." to
        "יושבים על האגן שלו, ברכיים צמודות לצלעות. רכבו על הגשר; שמרו משקל נמוך.",
    "Chest to chest across them, knees tight to their hip. Crossface and underhook stop the shrimp." to
        "חזה מול חזה לרוחבו, ברכיים צמודות לאגן שלו. הקרוספייס והאנדרהוק עוצרים את השרימפ.",
    "Behind them with the seatbelt and both hooks in. The strongest position in the sport." to
        "מאחוריו עם אחיזת חגורת בטיחות ושני ההוקים בפנים. העמדה החזקה ביותר בספורט.",
    "One of their legs trapped between yours. Get the underhook and come up on your side." to
        "אחת הרגליים שלו לכודה בין שלכם. קחו אנדרהוק ועלו על הצד.",
    "Control one arm at the wrist and pin it to your chest, then put your foot on their hip on the same side." to
        "שלטו ביד אחת בפרק היד והצמידו אותה לחזה, ואז שימו כף רגל על האגן שלו מאותו צד.",
    "Shrimp out to that side to get an angle, then swing your other leg over their head." to
        "עשו שרימפ לאותו צד כדי לקבל זווית, ואז העבירו את הרגל השנייה מעל הראש שלו.",
    "Squeeze your knees together, keep their thumb pointing up, and lift your hips slowly." to
        "הצמידו ברכיים, שמרו את האגודל שלו למעלה, והרימו את האגן לאט.",
    "Push one of their arms back to their hip and shoot the leg on that side over their shoulder." to
        "הדפו אחת מהידיים שלו לאגן וזרקו את הרגל מאותו צד מעל הכתף שלו.",
    "Pull their head down and lock your ankle behind your other knee." to
        "משכו את הראש שלו למטה ונעלו את הקרסול מאחורי הברך השנייה.",
    "Angle your hips off to the side of the trapped arm." to
        "הזיזו את האגן לצד של היד הלכודה.",
    "Pull the head down and squeeze your knees together to finish." to
        "משכו את הראש למטה והצמידו ברכיים כדי לסיים.",
    "As they posture up, open your guard, sit up and post one hand behind you." to
        "כשהוא מזדקף, פתחו את הגארד, התיישבו והישענו על יד אחת מאחוריכם.",
    "Reach your other arm over their shoulder to trap the arm on that side." to
        "העבירו את היד השנייה מעל הכתף שלו כדי ללכוד את היד מאותו צד.",
    "Bump your hips up and into them, rolling them over the trapped side." to
        "הרימו את האגן לתוכו וגלגלו אותו מעל הצד הלכוד.",
    "Come up into mount." to
        "עלו למאונט.",
    "Grip collar and sleeve, then open your guard and shrimp to an angle." to
        "אחזו בצווארון ובשרוול, פתחו את הגארד ועשו שרימפ לזווית.",
    "Bring your top shin across their stomach and drop your bottom leg to the mat behind their knee." to
        "העבירו את השוק העליונה לרוחב הבטן שלו והורידו את הרגל התחתונה למזרן מאחורי הברך שלו.",
    "Pull them onto your shin, then chop with the bottom leg as the top leg kicks, like scissors." to
        "משכו אותו על השוק וקצרו ברגל התחתונה בזמן שהעליונה בועטת, כמו מספריים.",
    "Follow them over into mount." to
        "עקבו אחריו למאונט.",
    "Frame both hands on their hips, elbows pinned tight to your own ribs." to
        "שימו את שתי הידיים כמסגרת על האגן שלו, מרפקים צמודים לצלעות שלכם.",
    "Bridge once to lift their weight, then shrimp your hips out to one side." to
        "עשו גשר אחד כדי להרים את המשקל שלו, ואז שרימפ עם האגן לצד אחד.",
    "Slide the bottom knee through the space and wedge it against their thigh." to
        "החליקו את הברך התחתונה דרך הרווח ותקעו אותה מול הירך שלו.",
    "Recover half guard, then repeat on the other side for full guard." to
        "חזרו לחצי גארד, ואז חזרו על זה בצד השני לגארד מלא.",
    "Trap their wrist and pin it to your chest; trap their foot on that same side with your own foot." to
        "לכדו את פרק היד שלו והצמידו לחזה; לכדו את כף הרגל שלו מאותו צד עם כף הרגל שלכם.",
    "Plant both feet and bridge explosively over your shoulder: hips up and toward their head." to
        "נטעו את שתי כפות הרגליים ועשו גשר מתפרץ מעל הכתף: אגן למעלה ולכיוון הראש שלו.",
    "Follow them over the trapped side and land inside their closed guard." to
        "עקבו אחריו מעל הצד הלכוד ונחתו בתוך הגארד הסגור שלו.",
    "Pin one of their wrists to the mat beside their head, elbow bent, palm up." to
        "הצמידו את אחד מפרקי הידיים שלו למזרן ליד הראש, מרפק כפוף, כף יד למעלה.",
    "Slide your other hand under their upper arm and grip your own wrist: the figure-four." to
        "העבירו את היד השנייה מתחת לזרוע שלו ואחזו בפרק היד שלכם: פיגורה ארבע.",
    "Keep their hand pinned to the mat and slide it down toward their hip." to
        "שמרו את היד שלו צמודה למזרן וגררו אותה לכיוון האגן שלו.",
    "Lift their elbow slightly to finish." to
        "הרימו מעט את המרפק שלו כדי לסיים.",
    "Grab their far wrist and put a figure-four on it, your other arm going under their upper arm." to
        "תפסו את פרק היד הרחוק שלו ושימו עליו פיגורה ארבע, כשהיד השנייה עוברת מתחת לזרוע שלו.",
    "Step your near leg over their head, or tight against it, to stop them rolling." to
        "העבירו את הרגל הקרובה מעל הראש שלו, או הצמידו אותה אליו, כדי שלא יתגלגל.",
    "Lift their arm away from their body, keeping the elbow bent." to
        "הרחיקו את היד שלו מהגוף, עם מרפק כפוף.",
    "Rotate their hand behind their back to finish." to
        "סובבו את היד שלו אל מאחורי הגב כדי לסיים.",
    "From the seatbelt, slide your choking arm under their chin until the crook of your elbow is at their throat." to
        "מאחיזת חגורת הבטיחות, החליקו את היד החונקת מתחת לסנטר עד שקפל המרפק על הגרון.",
    "Grip your other biceps, and put that hand on the back of their head." to
        "אחזו בבייספס השני ושימו את היד הזו מאחורי הראש שלו.",
    "Keep your head tight beside theirs and bring your elbows together." to
        "שמרו את הראש צמוד לשלו וקרבו את המרפקים.",
    "Expand your chest to finish. Don't just squeeze your arms." to
        "הרחיבו את החזה כדי לסיים. אל תלחצו רק עם הידיים.",
    "Win the crossface or the underhook on their far side first." to
        "נצחו קודם בקרוספייס או באנדרהוק בצד הרחוק.",
    "Slide your near knee diagonally across their thigh toward the mat on the far side." to
        "החליקו את הברך הקרובה באלכסון מעל הירך שלו לכיוון המזרן בצד הרחוק.",
    "Keep your other leg back and wide for base, with your weight on your knee and chest." to
        "השאירו את הרגל השנייה אחורה ורחבה לבסיס, עם המשקל על הברך והחזה.",
    "Cut all the way through, clear your trailing leg, and settle into side control." to
        "חתכו עד הסוף, שחררו את הרגל האחורית והתמקמו בשליטת צד.",
    // Drills added with every position animated.
    "On your back, feet on their hips and grips on their sleeves. Keep your knees between you and them." to
        "על הגב, כפות הרגליים על האגן שלו ואחיזות בשרוולים. שמרו את הברכיים ביניכם לבינו.",
    "Butterfly Guard" to
        "גארד פרפר",
    "Seated, both feet hooked inside their thighs, chest up. Underhook, then lift with a hook." to
        "בישיבה, שתי כפות הרגליים משולבות כווים בצד הפנימי של הירכיים שלו, החזה למעלה. קחו אנדרהוק והרימו עם הוו.",
    "De La Riva" to
        "דה לה ריבה",
    "Your leg hooks around their lead leg from outside, the other foot on their hip. Grip the ankle and a sleeve." to
        "הרגל שלכם נכרכת סביב הרגל הקדמית שלו מבחוץ, כף הרגל השנייה על האגן שלו. אחזו בקרסול ובשרוול.",
    "Knee on Belly" to
        "ברך על הבטן",
    "Shin across their stomach, far leg posted wide, hips up. Grip the collar and the far hip." to
        "השוק לרוחב הבטן שלו, הרגל הרחוקה פתוחה ונשענת, האגן למעלה. אחזו בצווארון ובאגן הרחוק.",
    "North-South" to
        "צפון-דרום",
    "Chest on their chest, head to their hips, your knees down by their head. Arms in, hips low." to
        "חזה על החזה שלו, הראש לכיוון האגן שלו, הברכיים על המזרן ליד הראש שלו. ידיים פנימה, אגן נמוך.",
    "Turtle" to
        "צב",
    "They are on knees and elbows; you are on their back, chest down, arms around them. Get the seatbelt first." to
        "הוא על הברכיים והמרפקים; אתם על הגב שלו, החזה למטה, הידיים סביבו. קחו קודם אחיזת חגורת בטיחות.",
    "Both standing in a collar tie, knees bent, heads up. Hand fight for inside position before you shoot." to
        "שניכם עומדים באחיזת עורף, ברכיים כפופות, ראש למעלה. היאבקו על המיקום הפנימי של הידיים לפני שאתם נכנסים.",
    "Kimura from Closed Guard" to
        "קימורה מגארד סגור",
    "When they post a hand on the mat, grab that wrist with your same-side hand." to
        "כשהוא נשען ביד על המזרן, תפסו את פרק היד הזה ביד מאותו צד.",
    "Sit up, reach over their shoulder and grab your own wrist: the figure-four." to
        "התיישבו, העבירו יד מעל הכתף שלו ותפסו את פרק היד שלכם: אחיזת ארבע.",
    "Fall back to your side, open your guard and shrimp out for an angle." to
        "היפלו לצד, פתחו את הגארד ועשו שרימפ כדי לקבל זווית.",
    "Rotate their hand behind their back, slowly, until they tap." to
        "סובבו את היד שלו אל מאחורי הגב, לאט, עד שהוא מקיש.",
    "Guillotine from Closed Guard" to
        "גיליוטינה מגארד סגור",
    "When their head drops forward, wrap your arm around the neck, forearm under the throat." to
        "כשהראש שלו נופל קדימה, כרכו את הזרוע סביב הצוואר, האמה מתחת לגרון.",
    "Grip your own wrist and keep their head tight to your chest." to
        "תפסו את פרק היד שלכם והצמידו את הראש שלו לחזה שלכם.",
    "Close your guard high on their back." to
        "סגרו את הגארד גבוה על הגב שלו.",
    "Arch back and pull your forearm up into their neck." to
        "קשתו את הגב ומשכו את האמה למעלה אל הצוואר שלו.",
    "Flower Sweep" to
        "סוויפ מטוטלת",
    "Control one arm at the sleeve so they can't post with it." to
        "שלטו ביד אחת דרך השרוול כדי שלא יוכל להישען עליה.",
    "Reach your other arm under their opposite leg and hook it." to
        "העבירו את היד השנייה מתחת לרגל הנגדית שלו ותפסו אותה.",
    "Open your guard and swing one leg high like a pendulum." to
        "פתחו את הגארד והניפו רגל אחת גבוה כמו מטוטלת.",
    "Chop them over toward the trapped arm and come up in mount." to
        "הפילו אותו לצד היד הלכודה ועלו למאונט.",
    "Armbar from Mount" to
        "בריח מרפק ממאונט",
    "From high mount, trap one arm against your chest with both arms." to
        "ממאונט גבוה, לכדו יד אחת שלו אל החזה שלכם בשתי הידיים.",
    "Post on their chest and swing your leg over their head, sitting close to the shoulder." to
        "היתמכו על החזה שלו והעבירו רגל מעל הראש שלו, בישיבה צמודה לכתף.",
    "Knees together, their thumb up, and lie back." to
        "ברכיים צמודות, האגודל שלו למעלה, ושכבו לאחור.",
    "Lift your hips slowly until they tap." to
        "הרימו את האגן לאט עד שהוא מקיש.",
    "Americana from Side Control" to
        "אמריקנה משליטת צד",
    "Pin their far wrist to the mat beside their head, elbow bent, palm up." to
        "הצמידו את פרק היד הרחוק שלו למזרן ליד הראש, מרפק כפוף, כף היד למעלה.",
    "Slide your other hand under their upper arm and grip your own wrist." to
        "העבירו את היד השנייה מתחת לזרוע שלו ותפסו את פרק היד שלכם.",
    "Keep your chest heavy so they can't turn into you." to
        "שמרו על חזה כבד כדי שלא יוכל להסתובב אליכם.",
    "Paint their hand toward their hip and lift the elbow, slowly." to
        "החליקו את היד שלו על המזרן לכיוון האגן והרימו את המרפק, לאט.",
    "Side Control: Frame and Shrimp" to
        "שליטת צד: מסגרת ושרימפ",
    "Build frames: forearm across their neck, other hand on their near hip." to
        "בנו מסגרות: האמה לרוחב הצוואר שלו, היד השנייה על האגן הקרוב.",
    "Bridge into them to open a sliver of space." to
        "עשו גשר לתוכו כדי לפתוח מעט מרווח.",
    "Shrimp your hips away and bring your near knee into the gap." to
        "עשו שרימפ עם האגן הרחק ממנו והכניסו את הברך הקרובה למרווח.",
    "Get the knee shield in and recover your guard." to
        "הכניסו מגן ברך והחזירו את הגארד.",
    "Bow and Arrow Choke" to
        "חנק קשת וחץ",
    "From the back, feed your top hand deep into their far collar." to
        "מהגב, הכניסו את היד העליונה עמוק לצווארון הרחוק שלו.",
    "Let one hook go and grab their near pant leg at the knee." to
        "שחררו וו אחד ותפסו את המכנס הקרוב שלו בגובה הברך.",
    "Turn onto your side and swing your freed leg over their near hip." to
        "הסתובבו לצד והעבירו את הרגל המשוחררת מעל האגן הקרוב שלו.",
    "Pull the collar and the leg in opposite directions to finish." to
        "משכו את הצווארון ואת הרגל לכיוונים מנוגדים כדי לסיים.",
    "Old School Sweep" to
        "סוויפ אולד סקול",
    "Win the deep underhook and come up onto your side." to
        "נצחו באנדרהוק עמוק ועלו על הצד.",
    "Reach under and grab the ankle of the leg trapped between yours." to
        "הגיעו מלמטה ותפסו את הקרסול של הרגל הלכודה בין הרגליים שלכם.",
    "Drive forward with your underhook and head; they can't post the trapped leg." to
        "דחפו קדימה עם האנדרהוק והראש; הוא לא יכול להישען על הרגל הלכודה.",
    "They tip over: come up on top." to
        "הוא נופל: עלו למעלה.",
    "Close the distance and change levels by bending your knees." to
        "סגרו מרחק ושנו גובה בכיפוף הברכיים.",
    "Take a deep step between their feet, knee down near their front foot." to
        "עשו צעד עמוק בין כפות הרגליים שלו, ברך על המזרן ליד כף הרגל הקדמית שלו.",
    "Wrap both legs behind the knees, head tight to their side." to
        "כרכו את שתי הרגליים מאחורי הברכיים, הראש צמוד לצד שלו.",
    "Drive through them, turning the corner, and land on top." to
        "דחפו דרכו, תוך פנייה הצידה, ונחתו למעלה.",
    "Osoto Gari" to
        "אוסוטו גארי",
    "Grip sleeve and collar and push their weight back onto one heel." to
        "אחזו בשרוול ובצווארון ודחפו את המשקל שלו לאחור על עקב אחד.",
    "Step your support foot beside their foot, chest to chest." to
        "הציבו את רגל התמיכה ליד כף הרגל שלו, חזה אל חזה.",
    "Swing your leg past theirs and reap it backward, thigh against thigh." to
        "הניפו את הרגל ליד שלו וקצרו אותה לאחור, ירך אל ירך.",
    "They fall onto their back; keep your balance and hold the grips." to
        "הוא נופל על הגב; שמרו על שיווי משקל ועל האחיזות.",
    "Tripod Sweep" to
        "סוויפ חצובה",
    "Grab the heel of one of their legs." to
        "תפסו את העקב של אחת הרגליים שלו.",
    "Hook your foot behind that same ankle so it can't step back." to
        "הוו את כף הרגל מאחורי אותו קרסול כדי שלא יוכל לצעוד אחורה.",
    "Push their other hip with your free foot, straightening your leg." to
        "דחפו את האגן השני שלו בכף הרגל החופשית, תוך יישור הרגל.",
    "As they fall back, come up on top." to
        "כשהוא נופל לאחור, עלו למעלה.",
    "Grip both their legs at the knees." to
        "אחזו בשתי הרגליים שלו בברכיים.",
    "Push the legs to one side and pin them to the mat." to
        "דחפו את הרגליים לצד אחד והצמידו אותן למזרן.",
    "Circle around to the other side, staying low." to
        "הקיפו לצד השני, תוך שמירה על גובה נמוך.",
    "Settle into side control, chest down, before you let go." to
        "התייצבו בשליטת צד, החזה למטה, לפני שאתם משחררים.",
    "Back Take from Turtle" to
        "לקיחת גב מצב",
    "Chest on their back and take a seatbelt grip." to
        "חזה על הגב שלו וקחו אחיזת חגורת בטיחות.",
    "Put in the near-side hook, keeping your chest pressed to them." to
        "הכניסו את הוו בצד הקרוב, והחזה נשאר צמוד אליו.",
    "Roll to your side, pulling them on top of you, and put in the second hook." to
        "התגלגלו לצד, משכו אותו מעליכם, והכניסו את הוו השני.",
    "Settle into back control with the seatbelt tight." to
        "התייצבו בשליטה בגב עם חגורת בטיחות הדוקה.",
    "Armbar from Knee on Belly" to
        "בריח מרפק מברך על הבטן",
    "When they push your knee, grab that arm and pull it up." to
        "כשהוא דוחף את הברך שלכם, תפסו את היד הזו ומשכו אותה למעלה.",
    "Step your far leg around their head." to
        "העבירו את הרגל הרחוקה סביב הראש שלו.",
    "Sit down close to their shoulder, knees together, thumb up." to
        "שבו צמוד לכתף שלו, ברכיים צמודות, אגודל למעלה.",
    "Lie back and lift your hips slowly." to
        "שכבו לאחור והרימו את האגן לאט.",
    "North-South Choke" to
        "חנק צפון-דרום",
    "Wrap your arm under their neck, their near arm trapped outside." to
        "כרכו את הזרוע מתחת לצוואר שלו, כשהיד הקרובה שלו לכודה בחוץ.",
    "Grip your own wrist, ribs tight against their neck." to
        "תפסו את פרק היד שלכם, הצלעות צמודות לצוואר שלו.",
    "Sprawl your hips back and drop your chest to close the choke." to
        "מתחו את האגן לאחור והורידו את החזה כדי לסגור את החנק.",
    "Hold until they tap; keep your hips heavy." to
        "החזיקו עד שהוא מקיש; שמרו על אגן כבד.",
    "Butterfly Hook Sweep" to
        "סוויפ וו מגארד פרפר",
    "Win an underhook on one side and control their other arm." to
        "נצחו באנדרהוק בצד אחד ושלטו ביד השנייה שלו.",
    "Fall to your side toward the arm you control, pulling them onto you." to
        "היפלו לצד לכיוון היד שאתם שולטים בה, ומשכו אותו עליכם.",
    "Lift with the hook, raising their leg as you roll." to
        "הרימו עם הוו את הרגל שלו תוך כדי גלגול.",
    "Follow through and land on top in mount." to
        "המשיכו את התנועה ונחתו למעלה במאונט.",
)
