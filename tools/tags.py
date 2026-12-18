"""Etiquetas temáticas por evento, asignadas a mano (para futuros modos por categoría).
Códigos: G=guerras, W2=segunda-guerra-mundial, A=arte-y-cultura, C=ciencia-y-tecnologia,
E=espacio, X=exploracion, R=religion, P=politica, D=deportes, Z=desastres, $=economia,
AR=argentina, LA=latinoamerica"""
CODES = {"G": "guerras", "W2": "segunda-guerra-mundial", "A": "arte-y-cultura", "C": "ciencia-y-tecnologia",
         "E": "espacio", "X": "exploracion", "R": "religion", "P": "politica", "D": "deportes", "Z": "desastres",
         "$": "economia", "AR": "argentina", "LA": "latinoamerica"}
RAW = """
se-construye-la-gran-piramide-de-guiza A
el-codigo-de-hammurabi P
la-batalla-de-qadesh G
los-primeros-juegos-olimpicos D
la-fundacion-de-roma P
nace-confucio R
la-batalla-de-maraton G
la-batalla-de-las-termopilas G
comienza-la-construccion-del-partenon A
muere-socrates P
la-batalla-de-gaugamela G
muere-alejandro-magno G P
qin-shi-huang-unifica-china G P
anibal-cruza-los-alpes G
la-destruccion-de-cartago G
julio-cesar-cruza-el-rubicon G P
el-asesinato-de-julio-cesar P
la-batalla-de-actium G
octavio-recibe-el-titulo-de-augusto P
el-gran-incendio-de-roma Z
la-erupcion-del-vesubio Z
se-inaugura-el-coliseo A
comienza-el-muro-de-adriano G
el-edicto-de-milan R P
el-concilio-de-nicea R
los-visigodos-saquean-roma G
cae-el-imperio-romano-de-occidente P
se-consagra-santa-sofia A R
la-hegira R
la-batalla-de-tours-poitiers G R
los-vikingos-atacan-lindisfarne G
carlomagno-es-coronado-emperador P R
el-gran-cisma-de-oriente R
la-batalla-de-hastings G
nace-la-universidad-de-bolonia C
los-cruzados-toman-jerusalen G R
gengis-kan-es-proclamado-gran-kan P G
la-carta-magna P
se-funda-tenochtitlan LA
la-peste-negra-llega-a-europa Z
juana-de-arco-muere-en-la-hoguera G R
la-caida-de-constantinopla G
la-biblia-de-gutenberg C R
la-toma-de-granada G R
colon-llega-a-america X LA
el-tratado-de-tordesillas P X LA
vasco-da-gama-llega-a-la-india X
cabral-llega-a-brasil X LA
miguel-angel-termina-la-boveda-de-la-capilla-six A
lutero-publica-sus-95-tesis R
muere-leonardo-da-vinci A C
cae-tenochtitlan G LA
termina-la-primera-vuelta-al-mundo X
pizarro-captura-a-atahualpa G LA
copernico-publica-su-teoria-heliocentrica C E
isabel-i-es-coronada-reina-de-inglaterra P
la-batalla-de-lepanto G
la-masacre-de-san-bartolome R
juan-de-garay-funda-buenos-aires AR LA
la-derrota-de-la-armada-invencible G
el-edicto-de-nantes R P
muere-isabel-i-de-inglaterra P
se-publica-la-primera-parte-del-quijote A
la-conspiracion-de-la-polvora P R
se-funda-jamestown X
galileo-descubre-las-lunas-de-jupiter C E
galileo-es-condenado-por-la-inquisicion C R
la-paz-de-westfalia G P
ejecutan-a-carlos-i-de-inglaterra P
el-gran-incendio-de-londres Z
newton-publica-los-principia C
el-terremoto-de-lisboa Z
cook-llega-a-botany-bay X
la-declaracion-de-independencia-de-ee-uu P
el-primer-vuelo-tripulado-en-globo C
la-primera-flota-llega-a-sidney X
la-toma-de-la-bastilla P
muere-mozart A
ejecutan-a-luis-xvi P
la-primera-vacuna C
se-encuentra-la-piedra-de-rosetta C A
la-independencia-de-haiti P LA
napoleon-es-coronado-emperador P
la-batalla-de-trafalgar G
la-revolucion-de-mayo P AR LA
el-grito-de-dolores P LA
la-batalla-de-waterloo G
la-declaracion-de-independencia-argentina P AR LA
la-batalla-de-chacabuco G AR LA
la-batalla-de-boyaca G LA
la-batalla-de-pichincha G LA
la-independencia-de-brasil P LA
se-estrena-la-novena-sinfonia-de-beethoven A
la-batalla-de-ayacucho G LA
se-inaugura-el-ferrocarril-liverpool-manchester C $
darwin-llega-a-las-galapagos C X
se-presenta-el-daguerrotipo C A
el-primer-telegrama-de-morse C
se-encuentra-oro-en-california $
el-manifiesto-comunista P
el-origen-de-las-especies C
se-proclama-el-reino-de-italia P
comienza-la-guerra-de-secesion G
la-batalla-de-gettysburg G
asesinan-a-abraham-lincoln P
ee-uu-abole-la-esclavitud P
se-inaugura-el-canal-de-suez $
se-proclama-el-imperio-aleman P
la-comuna-de-paris P
bell-patenta-el-telefono C
edison-patenta-la-lampara-incandescente C
la-erupcion-del-krakatoa Z
se-inaugura-la-estatua-de-la-libertad A
brasil-abole-la-esclavitud P LA
se-termina-la-torre-eiffel A
r-ntgen-descubre-los-rayos-x C
la-primera-funcion-de-cine A C
los-primeros-juegos-olimpicos-modernos D
muere-la-reina-victoria P
se-entregan-los-primeros-premios-nobel C A
el-primer-vuelo-de-los-hermanos-wright C
el-ano-milagroso-de-einstein C
el-terremoto-de-san-francisco Z
el-evento-de-tunguska Z E
sale-a-la-venta-el-ford-modelo-t C $
marie-curie-gana-su-segundo-nobel C
bingham-llega-a-machu-picchu X LA
roban-la-mona-lisa A
amundsen-llega-al-polo-sur X
la-ley-saenz-pena P AR LA
se-hunde-el-titanic Z
asesinan-a-francisco-fernando P G
se-inaugura-el-canal-de-panama $ LA
la-revolucion-de-octubre P
el-armisticio-de-la-primera-guerra-mundial G
el-tratado-de-versalles G P
se-descubre-la-tumba-de-tutankamon C A
lindbergh-cruza-el-atlantico X C
fleming-descubre-la-penicilina C
el-crac-de-wall-street $
gandhi-inicia-la-marcha-de-la-sal P
la-final-del-primer-mundial-de-futbol D AR LA
hitler-llega-al-poder P W2
comienza-la-larga-marcha G P
comienza-la-guerra-civil-espanola G
el-desastre-del-hindenburg Z
alemania-invade-polonia G W2
el-ataque-a-pearl-harbor G W2
el-dia-d G W2
termina-la-guerra-en-europa G W2
la-bomba-atomica-sobre-hiroshima G W2
el-17-de-octubre P AR LA
nace-la-onu P
peron-asume-su-primera-presidencia P AR LA
la-independencia-de-la-india P
se-promulga-el-voto-femenino-en-argentina P AR LA
asesinan-a-gandhi P
se-proclama-el-estado-de-israel P
la-declaracion-universal-de-los-derechos-humanos P
mao-proclama-la-republica-popular-china P
el-maracanazo D LA
muere-eva-peron P AR LA
se-publica-la-estructura-del-adn C
primeros-en-la-cima-del-everest X
el-lanzamiento-del-sputnik C E
triunfa-la-revolucion-cubana P LA
yuri-gagarin-el-primer-hombre-en-el-espacio C E
se-levanta-el-muro-de-berlin P
la-crisis-de-los-misiles-en-cuba G P LA
i-have-a-dream P
asesinan-a-john-f-kennedy P
los-beatles-en-el-show-de-ed-sullivan A
el-primer-trasplante-de-corazon C
el-mayo-frances P
el-hombre-llega-a-la-luna C E X
comienza-woodstock A
el-primer-mensaje-de-arpanet C
el-golpe-de-pinochet P LA
nixon-renuncia P
la-caida-de-saigon G
muere-franco P
el-concorde-inicia-sus-vuelos-comerciales C
el-golpe-de-estado-de-1976 P AR LA
muere-elvis-presley A
argentina-gana-su-primer-mundial D AR LA
juan-pablo-ii-es-elegido-papa R
jomeini-regresa-a-iran R P
asesinan-a-john-lennon A
el-desembarco-en-malvinas G AR LA
vuelve-la-democracia-a-la-argentina P AR LA
apple-lanza-la-macintosh C
live-aid A
explota-el-transbordador-challenger C E Z
el-accidente-de-chernobil Z C
la-mano-de-dios-y-el-gol-del-siglo D AR LA
la-masacre-de-tiananmen P
la-caida-del-muro-de-berlin P
mandela-sale-de-prision P
se-lanza-el-telescopio-hubble C E
la-world-wide-web-se-hace-publica C
se-disuelve-la-union-sovietica P
el-primer-sms C
mandela-asume-la-presidencia P
el-atentado-a-la-amia Z AR LA
sale-windows-95 C
se-presenta-la-oveja-dolly C
deep-blue-vence-a-kasparov C D
se-publica-el-primer-harry-potter A
hong-kong-vuelve-a-china P
muere-lady-di P
se-funda-google C $
nace-wikipedia C
los-atentados-del-11-de-septiembre Z P
renuncia-de-la-rua P $ AR LA
empiezan-a-circular-los-billetes-de-euro $
se-lanza-facebook C
los-atentados-del-11-m-en-madrid Z P
el-tsunami-del-oceano-indico Z
el-primer-video-de-youtube C A
el-huracan-katrina Z
el-primer-tuit C
steve-jobs-presenta-el-iphone C
quiebra-lehman-brothers $
nace-bitcoin C $
obama-asume-la-presidencia P
se-lanza-instagram C
el-terremoto-y-tsunami-de-japon Z
se-anuncia-el-boson-de-higgs C
bergoglio-es-elegido-papa R AR LA
se-detectan-ondas-gravitacionales C E
el-referendum-del-brexit P
la-primera-foto-de-un-agujero-negro C E
se-incendia-notre-dame Z A
la-oms-declara-la-pandemia-de-covid-19 Z C
muere-diego-maradona D AR
perseverance-aterriza-en-marte C E
se-lanza-el-telescopio-james-webb C E
rusia-invade-ucrania G
muere-la-reina-isabel-ii P
se-lanza-chatgpt C
argentina-campeon-del-mundo-en-qatar D AR LA
muere-el-papa-francisco R AR LA
leon-xiv-es-elegido-papa R
"""
TAGS = {}
for line in RAW.strip().splitlines():
    parts = line.split()
    TAGS[parts[0]] = [CODES[c] for c in parts[1:]]
