// Πού υπάρχει στ' αλήθεια κάθε βιβλίο. Μπαίνει μόνο σελίδα που ανοίξαμε και ήταν του σωστού βιβλίου.
// Στην Πολιτεία μπαίνουν μόνο όσα έγραφαν «Διαθέσιμο» ή «Λίγα Τεμάχια», όχι τα εξαντλημένα.
export const CHECKED = '31 Δεκεμβρίου 2026';

/** Πολιτεία, ακριβώς η ίδια έκδοση: η διεύθυνση αρχίζει με το ISBN του βιβλίου μας. */
export const SAME_EDITION = `
9786180114560-izabel-aliede-psuxogios-o-iaponas-erasths
9786180120134-f-maikl-paton-psuxogios-h-filosofia-se-komiks
9786180122794-souzan-kolins-psuxogios-kotsufokissa-agones-peinas-trito-biblio
9786180126327-izabel-aliede-psuxogios-pera-ap-ton-xeimona
9786180127126-dani-daniel-m-openxaimer-psuxogios-h-psuxologia-se-komiks
9786180127553-lena-mada-psuxogios-taxidi-sth-benetia
9786180133264-lena-mada-psuxogios-oi-treis-asoi
9786180134865-izabel-aliede-psuxogios-makru-petalo-apo-thalassa
9786180136098-menios-sakellaropoulos-psuxogios-ta-dekaexi-grammata
9786180140262-mat-xeig-psuxogios-mesanuxta-sth-bibliothhkh-xartodeth-ekdosh
9786180142426-izabel-aliede-psuxogios-bioleta
9786180152531-anna-kandarakh-psuxogios-ta-xromata-pou-eseis-mou-mathate
9786180155105-stelios-arodou
9786180311914-alkh-zeh-metaixmio-poso-tha-zhseis-akoma-giagia-xartodeth-ekdosh
9786180312553-ernesto-sabato-metaixmio-to-tounel
9786180320527-robert-makfarlan-metaixmio-upogaia-ena-taxidi-sta-bathh-ths-ghs-kai-tou-xronou
9786180327656-alkh-zeh-metaixmio-to-kaplani-ths-bitrinas-GRAPHIC-NOVEL-diaskefh-stella-stergiou-georgia-zaxarh
9786180332230-kler-kigan-metaixmio-mikra-pragmata-san-ki-afta
9786180704976-mariana-enrikes-patakhs-oi-kindunoi-tou-na-kapnizeis-sto-krebati
9786180705003-samada-sbeblin-patakhs-kedouki
9786180706338-kristofer-paolini-patakhs-mertag-xartodeth-ekdosh-o-kosmos-tou-eragon-5
9786180715361-dhmhtrios-o-kbadikos-muthos-tou-sisufou-dokimio-gia-thn-kbadikh-proelefsh-tou-paralogou
9786181000619-MEL-h-methodos-afhste-tous
9786182204832-alis-ozman-dioptra-elpizo-kapoios-na-me-akouei
9786185004996-isaak-basebis-singer-kixlh-sosa
9786185267162-edouar-loi-adipodes-na-teleionoume-me-ton-edu-belgel
9786185267278-klarise-lispektor-adipodes-oikogeneiakoi-desmoi
9786185400231-ariana-xargoik-opera-skotosou-agaph
9786185549305-politeies-h-aisxrh-kuria-e
9786185571399-basilhs-palaiokostas-ekdoseis-ton-sunadelfon-oi-ena-fusiologiko-paidi-istories-apo-mia-allh-epoxh
9786185598037-fernada-meltsor-doma-h-epoxh-ton-tufonon
9786185598181-fernada-meltsor-doma-paradais
9786185598310-fernada-meltsor-doma-edo-den-einai-maϊami
9786185598570-efthumhs-kardia-g
9786185617264-akoueke-emezi-a-e-siola-alexiou-stereoma-o-thanatos-tou-bibek-oji
9786185763138-pablo-d-ors-surtari-biografia-ths-siophs-sudomo-dokimio-gia-ton-dialogismo
9786188445901-delia-oouens-doma-ekei-pou-tragoudane-oi-karabides
9789600118490-jon-goiliams-GUTENBERG-o-stoouner-ALDINA-5
9789600123616-natasa-bodin-GUTENBERG-me-katagogh-apo-th-marioupolh-ALDINA-52
9789600125580-mario-benedeti-GUTENBERG-anoixh-me-mia-spasmenh-gonia-Aldlina-91
9789600311792-efgenia-fakinou-kastanioths-h-meroph-htan-to-prosxhma
9789600318357-efgenia-fakinou-kastanioths-ekato-dromoi-kai-mia-nuxta
9789600326215-xouan-karlos-oneti-kastanioths-h-sudomh-zoh
9789600326239-doubrafka-ougresits-kastanioths-to-mouseio-ths-anef-oron-sunthhkologhshs
9789600326789-efgenia-fakinou-kastanioths-tuflomuga
9789600328790-ioanna-karustianh-kastanioths-koustoumi-sto-xoma
9789600339659-ioanna-bourazopoulou-kastanioths-to-mustiko-nero
9789600342413-enrike-bila-matas-kastanioths-h-nosos-tou-modano
9789600343762-efgenia-fakinou-kastanioths-filodoxies-khpou
9789600348224-efgenia-fakinou-kastanioths-gia-na-dei-th-thalassa
9789600349979-roberto-bolanio-kastanioths-oi-agrioi-detektib
9789600351316-stelios-mainas-kastanioths-ta-fainomena-apatoun
9789600353341-efgenia-fakinou-kastanioths-to-treno-ton-nefon
9789600355949-efgenia-fakinou-kastanioths-planodioi-theristes
9789600359381-ioanna-karustianh-kastanioths-to-faragi
9789600360257-efgenia-fakinou-kastanioths-sto-afti-ths-alepous
9789600363722-katerina-gogou-kastanioths-mou-moiazei-o-anthropos-m-enan-hlio-pou-kaigetai-apo-monos-tou-sunedefxeis-keimena-dokoumeda
9789600363869-efgenia-fakinou-kastanioths-nuxterinh-akroash-sklhrodeth-ekdosh
9789600366655-ioanna-bourazopoulou-kastanioths-kexribarenia-erhmos-xartodeth-ekdosh-o-drakos-ths-prespas-deutero-biblio
9789600401073-efgenia-fakinou-kedros-mia-mikrh-kalokairinh-istoria
9789600436983-federiko-garthia-lorka-kedros-germa
9789600439144-dido-sothriou-kedros-ta-prota-bhmata-tou-psuxrou-polemou-1945-1947-ena-anekdoto-xeirografo-gia-th-diethnh-politikh
9789600449594-dido-sothriou-kedros-anaskafes-anamnhseis-sunaisthhmata-skepseis
9789600450309-dido-sothriou-kedros-hroes-kai-adihroes-triada-dihghmata-1931-1991
9789600501339-straths-muribhlhs-estia-o-basilhs-o-arbaniths
9789600515176-misel-ouelbek-estia-o-xarths-kai-h-epikrateia
9789601602059-soth-triadafullou-patakhs-ftoxh-margo
9789601606743-soth-triadafullou-patakhs-albatros
9789601614779-soth-triadafullou-patakhs-sugxoresh
9789601618937-filippos-mandhlaras-patakhs-h-fegarosoupa
9789601621388-soth-triadafullou-patakhs-kinezika-koutia-tesseris-epoxes-tou-detektib-malooun
9789601625690-nina-xaiams-patakhs-eisagogh-sth-meleth-ths-glossas
9789601627649-soth-triadafullou-patakhs-ligo-apo-to-aima-sou
9789601627731-xouan-roulfo-patakhs-o-kabos-stis-floges
9789601642727-soth-triadafullou-patakhs-gia-thn-agaph-ths-geometrias
9789601644325-soth-triadafullou-patakhs-milodas-me-thn-alikh-gia-th-filosofia-kai-to-nohma-ths-zohs
9789601651323-soth-triadafullou-patakhs-spanies-gaies
9789601651361-artouro-pereth-reberte-patakhs-to-tango-ths-palias-frouras
9789601651408-zoel-diker-patakhs-h-alhtheia-gia-thn-upothesh-xarru-kebert
9789601660226-soth-triadafullou-patakhs-mhxanikoi-katarraktes
9789601663777-soth-triadafullou-patakhs-to-telos-tou-kosmou-se-agliko-khpo-zoh-kai-thanatos-tou-lousious-preskot
9789601664989-th-giorgos-mafrogordatos-patakhs-1915-o-ethnikos-dixasmos
9789601672373-isidoros-zourgos-patakhs-liges-kai-mia-nuxtes
9789601680965-fernado-arabourou-patakhs-patrida
9789601682501-soth-triadafullou-patakhs-monoi-ston-kosmo-efropaioi-sugrafeis-adiamerikanismos-kai-amerikanikh-monaxia
9789601682877-soth-triadafullou-patakhs-to-louna-park-sto-iero-bouno
9789601684413-samada-sbeblin-patakhs-apostash-asfaleias
9789601684468-zoel-diker-patakhs-h-exafanish-ths-stefani-meiler
9789601687223-xrhstos-xomenidhs-patakhs-o-basilias-ths
9789601689845-samada-sbeblin-patakhs-epta-adeia-spitia
9789601692845-soth-triadafullou-patakhs-sikeliko-eidullio
9789601697949-kasares-adolfo-biou-patakhs-to-oneiro-ton-hroon
9789602082461-edouardo-medotha-s-i-zaxaropoulos-h-alhtheia-gia-thn-upothesh-sabolta
9789602242131-jokoda-beli-epoxh-sugxronh-h-gunaika-folia
9789602630488-mari-diai-astarth-h-magissa
9789602743485-k-joan-roouling-psuxogios-o-xari-poter-kai-h-filosofikh-lithos-xari-poter-proto-biblio
9789602744017-k-joan-roouling-psuxogios-o-xari-poter-kai-h-kamara-me-ta-mustika-xari-poter-deftero-biblio
9789602744819-k-joan-roouling-psuxogios-o-xari-poter-kai-to-kupello-ths-fotias-xari-poter-tetarto-biblio
9789602749661-k-joan-roouling-psuxogios-o-xari-poter-kai-o-hmiaimos-prigips-xari-poter-ekto-biblio
9789602830420-pol-lafarg-roes-to-dikaioma-sthn-tebelia
9789602833025-abdon-oubidia-roes-xeimoniatikh-polh
9789602935637-zorz-sarh-patakhs-krima-kai-adiko
9789603103349-idro-modaneli-themelio-istoria-ton-ellhnon
9789603252726-albaro-moutis-agra-h-teleftaia-skala-tou-trab-sthmer
9789603252771-karlos-fouedes-agra-o-thanatos-tou-artemio-krous
9789603253679-ii-pako-ignasio-taibo-agra-xoris-aisio-telos
9789603257370-karlos-fouedes-agra-konstansia-kai-alles-istories-gia-parthenous
9789603257523-xose-karlos-mariategi-agra-efta-dokimia-gia-thn-ermhneia-ths-peroubianhs-pragmatikothtas
9789603259626-gijak-laor-agra-o-muthos-tou-fileleftherou-sionismou-oi-sugrafeis-ths-eirhnhs-sto-israhl
9789603350682-federiko-garthia-lorka-hridanos-h-thafmasth-balomatou
9789603483205-zan-bodrigiar-plethron-omoiomata-kai-prosomoiosh
9789603520283-platon-kaktos-platon-subosion-h-peri-erotos
9789603649342-giannhs-xanthoulhs-dioptra-thn-kuriakh-exoume-gamo
9789603780823-piter-makrij-patakhs-grammatikh-ths-ellhnikhs-glossas
9789603824688-jorj-orgouel-kaktos-1984-o-megalos-adelfos
9789604080052-nikanor-para-ekath-poihmata-kai-adipoihmata
9789604357420-jonathan-koou-polis-o-kurios-gouailder-ki-ego
9789604358007-zaoume-kabre-polis-mas-katabroxthizei-h-fotia
9789604358090-mari-diai-polis-h-ekdikhsh-einai-dikh-mou
9789604532827-k-joan-roouling-psuxogios-o-xari-poter-kai-oi-klhroi-tou-thanatou-xari-poter-ebdomo-biblio
9789604537754-kaith-oikonomou-psuxogios-lefkh-orxidea
9789604619641-maia-loude-kleidarithmos-h-istoria-ton-melisson
9789604845439-stamaths-krimizhs-papadopoulos-ola-se-mia-zoh-apo-ton-hlio-ston-galaxia
9789604972746-patrik-rothfas-ANUBIS-to-onoma-tou-anemou
9789604975488-patrik-rothfas-ANUBIS-osa-foboudai-oi-sofoi-proto-biblio
9789604975495-patrik-rothfas-ANUBIS-osa-foboudai-oi-sofoi-deftero-biblio
9789604979318-bili-xeiz-ANUBIS-to-expres-tou-mesonuktiou
9789605011505-alkh-zeh-metaixmio-o-megalos-peripatos-tou-petrou-xartodeth-ekdosh
9789605019815-manos-eleftheriou-metaixmio-mafra-matia-o-markos-bambakarhs-kai-h-surianh-koinonia-sta-xronia-1905-1920
9789605051037-roberto-bolanio-agra-fulaxto
9789605054199-thomas-korobinhs-agra-h-teleftaia-ora-tou-odussea-androutsou-oligh-besa-ore-bratime
9789605184902-komfoukios-indiktos-ta-analekta-tou-komfoukiou-filosofikes-sunomilies-me-tous-mathhtes-tou
9789605210236-tom-robins-aiolos-to-aroma-tou-oneirou
9789605210625-tom-robins-aiolos-o-xoros-ton-efta-peplon
9789605210977-xose-ortega-i-gaset-aiolos-dokimia-gia-ton-erota
9789605213817-JACQUELINE-ego-pou-den-gnorisa-tous-adres-2h-ekdosh
9789605244934-sullogiko-panepisthmiakes-ekdoseis-krhths-pek-eisagogh-sthn-arxaia-filosofia
9789605245399-jeims-bini-panepisthmiakes-ekdoseis-krhths-pek-astrofusikh-mia-sunoptikh-eisagogh
9789605273965-a-o-megas-patriarxhs-kon-leos-fotios-armos-o-hgemon-xartodeth-ekdosh-metafrash-sxolia-ioannhs-plexidas
9789605451172-migel-delibes-potamos-pede-ores-me-ton-mario
9789605451974-bigdis-giort-potamos-diathhkh-kai-parakatathhkh
9789605664282-alkh-zeh-metaixmio-h-arraboniastikia-tou-axillea-nea-xartodeth-ekdosh
9789605721510-drou-deigouolt-ikaros-h-mera-pou-ta-kragionia-ta-parathsan
9789605724023-marike-loukas-reinebeld-ikaros-dusforei-h-nuxta
9789605726546-manos-suntheths-xajidakis-ikaros-ta-sxolia-tou-tritou-ekdosh-2024
9789605728144-ANDREA-h-epeteios
9789605940065-kristof-galfar-kaledhs-to-suban-sta-xeria-sas-ena-taxidi-ston-pragmatiko-kosmo-ths-episthmhs
9789606057694-kostas-krommudas-dioptra-mia-nuxta-akomh
9789606207600-xarper-li-BELL-otan-skotonoun-ta-kotsufia-sklhrodeth-ekdosh
9789606235696-a-robert-xainlain-ANUBIS-stratiotes-tou-subados-STARSHIP-TROOPERS
9789606352096-skot-pek-pedio-o-dromos-o-ligotero-taxidemenos-mia-nea-psuxologia-ths-agaphs-ton-paradosiakon-axion-kai-ths-pnefmatikhs-anaptuxhs-epeteiakh-ekdosh
9789606451515-maia-loude-kleidarithmos-h-istoria-ton-alogon
9789606454400-maia-loude-kleidarithmos-h-istoria-ton-dedron
9789606458583-SELVA-oi-plinthopoioi
9789606530500-giorn-lir-xorst-dioptra-shmeio-mhden
9789606530616-pasxalia-traflou-dioptra-h-giatrina
9789607073150-lois-sepoulbeda-opera-enas-geros-pou-diabaze-istories-agaphs
9789607073365-lois-sepoulbeda-opera-h-istoria-tou-gatou-pou-emathe-s-ena-glaro-na-petaei
9789607073372-lois-sepoulbeda-opera-to-hmerologio-enos-efaisthhtou-KILLER
9789607073457-lois-sepoulbeda-opera-an-den-exeis-pou-na-klapseis
9789607073464-daniel-tsabaria-opera-an-me-xanadeite-grafte-mou
9789607073495-lois-sepoulbeda-opera-HOT-LINE-kai-giakare
9789607073655-lois-sepoulbeda-opera-xronika-tou-perithoriou
9789607073822-daniel-tsabaria-opera-to-kokkino-sto-ftero-tou-papagalou
9789607309129-p-ritsard-fainman-panepisthmiakes-ekdoseis-krhths-pek-o-xarakthras-tou-fusikou-nomou
9789607360496-dhmhtrhs-xajhs-rodakio-to-to-telos-ths-mikrhs-mas-polhs
9789607437631-anthologia-ekath-ta-ekato-oraiotera-erotika-poihmata-ths-ispanikhs-glossas-diglossh-ekdosh-ellhinka-ispanika
9789607721976-kikh-dhmoula-ikaros-o-filopaigmon-muthos
9789608219175-de-toro-xesous-migel-de-toro-sados-souso-tou-eikostou-protou-ekdoseis-asthenoforo
9789608350472-ena-lousia-portela-potamos-ekato-boukalia-sto-rafi
9789608397101-xose-manouel-faxardo-opera-enas-daimonas-sthn-porta
9789608397484-lois-sepoulbeda-opera-istories-apo-do-ki-apo-kei
9789609515184-makhs-probatas-VOICE-ATHENS-21-uperoxoi-ellhnes-miloun-gia-thn-athhna
9789609775335-deibid-greber-ekpiptodes-stasei-stis-aparxes-tou-sugxronou-adiexodou-skepseis-gia-thn-ierarxia-thn-katanalosh-ton-fetixismo-thn-axia-tous-tropous-paragoghs
`.trim().split('\n');

/** Πολιτεία, ίδιος τίτλος και συγγραφέας σε άλλη έκδοση: [τίτλος, συγγραφέας, σελίδα] */
export const OTHER_EDITION = [
  ['Βίος και πολιτεία του Αλέξη Ζορμπά', 'Νίκος Καζαντζάκης', '9786182201367-nikos-kazadzakhs-dioptra-bios-kai-politeia-tou-alexh-zorba'],
  ['Ο Καπετάν Μιχάλης', 'Νίκος Καζαντζάκης', '9786182202074-nikos-kazadzakhs-dioptra-o-kapetan-mixalhs-epeteiakh-sklhrodeth-ekdosh'],
  ['Αναφορά στον Γκρέκο', 'Νίκος Καζαντζάκης', '9786182202012-nikos-kazadzakhs-dioptra-anafora-ston-greko-epeteiakh-sklhrodeth-ekdosh'],
  ['Το χρονικό μιας πολιτείας', 'Παντελής Πρεβελάκης', '9789600502077-padelhs-prebelakhs-estia-to-xroniko-mias-politeias'],
  ['Ο βίος του Ισμαήλ Φερίκ πασά', 'Ρέα Γαλανάκη', '9789600346183-rea-galanakh-kastanioths-o-bios-tou-ismahl-ferik-pasa-SPINA-NEL-CUORE'],
  ['Το νησί', 'Βικτόρια Χίσλοπ', '9786180136272-biktoria-xislop-psuxogios-to-nhsi'],
  ['Η Παναγιά η Γοργόνα', 'Στράτης Μυριβήλης', '9789600501797-straths-muribhlhs-estia-h-panagia-h-gorgona'],
  ['Η δασκάλα με τα χρυσά μάτια', 'Στράτης Μυριβήλης', '9789600501964-straths-muribhlhs-estia-h-daskala-me-ta-xrusa-matia'],
  ['Η Φόνισσα', 'Αλέξανδρος Παπαδιαμάντης', '9786180225495-alexandros-papadiamadhs-minoas-h-fonissa'],
  ['Ο ζητιάνος', 'Ανδρέας Καρκαβίτσας', '9789602280270-andreas-karkabitsas-damianos-o-zhtianos'],
  ['Ο Συνταγματάρχης Λιάπκιν', 'Μ. Καραγάτσης', '9789600500851-m-karagatshs-estia-o-sudagmatarxhs-liapkin'],
  ['Η μεγάλη χίμαιρα', 'Μ. Καραγάτσης', '9789600510126-m-karagatshs-estia-h-megalh-ximaira'],
  ['Μικρά Αγγλία', 'Ιωάννα Καρυστιάνη', '9789600370577-ioanna-mikra-aglia-sklhrodeth-ekdosh'],
  ['Η τιμή και το χρήμα', 'Κωνσταντίνος Θεοτόκης', '9786188299801-konstadinos-theotokhs-idees-h-timh-kai-to-xrhma'],
  ['Η ζωή και ο θάνατος του Καραβέλα', 'Κωνσταντίνος Θεοτόκης', '9789600502114-konstadinos-theotokhs-estia-h-zoh-kai-o-thanatos-tou-karabela'],
  ['Ο κόκκινος βράχος', 'Γρηγόριος Ξενόπουλος', '9789603020707-grhgorios-xenopoulos-blassh-adelfoi-o-kokkinos-braxos'],
  ['Η λυγερή', 'Ανδρέας Καρκαβίτσας', '9789600506129-andreas-karkabitsas-estia-h-lugerh'],
  ['Θάνατος παλικαριού', 'Κωστής Παλαμάς', '9789607317094-kosths-palamas-nostos-thanatos-palikariou'],
  ['Η κάθοδος των εννιά', 'Θανάσης Βαλτινός', '9789600513004-thanashs-baltinos-estia-h-kathodos-ton-ennia'],
  ['Ιμαρέτ', 'Γιάννης Καλπούζος', '9786180113488-giannhs-kalpouzos-psuxogios-oi-duo-filoi-kai-o-pappous-ismahl-imaret-proto-biblio'],
  ['Για ένα φιλότιμο', 'Γιώργος Ιωάννου', '9789600400496-giorgos-ioannou-kedros-gia-ena-filotimo'],
  ['Ζ', 'Βασίλης Βασιλικός', '9789600118124-basilhs-basilikos-GUTENBERG-z-fadastiko-dokimader-enos-eglhmatos-ALDINA-3'],
  ['Το νήμα', 'Βικτόρια Χίσλοπ', '9786180143331-biktoria-xislop-psuxogios-to-nhma'],
  ['Πυραμίδα 67', 'Ρένος Αποστολίδης', '9786188268791-hr-renos-apostolidhs-nea-ellhnika-ta-puramida-67-to-biblio-tou-emfuliou'],
  ['Γκιακ', 'Δημοσθένης Παπαμάρκος', '9789601687582-dhmosthenhs-papamarkos-patakhs-giak'],
  ['Το 10', 'Μ. Καραγάτσης', '9789600510560-m-karagatshs-estia-to-deka'],
  ['Γιούγκερμαν', 'Μ. Καραγάτσης', '9789600513059-m-karagatshs-estia-o-giougerman-kai-ta-sterna-tou-protos-tomos-sklhrodeth-ekdosh'],
  ['Το τρίτο στεφάνι', 'Κώστας Ταχτσής', '9786180137316-kostas-taxtshs-psuxogios-to-trito-stefani'],
  ['Τρελαντώνης', 'Πηνελόπη Δέλτα', '9789605696801-s-phneloph-delta-papadopoulos-treladonhs'],
  ['Αργώ', 'Γιώργος Θεοτοκάς', '9789600501469-georgios-theotokas-estia-argo-protos-tomos'],
  ['Γαλήνη', 'Ηλίας Βενέζης', 'hlias-benezhs-estia-galhnh-sklhrodeth-ekdosh'],
  ['Λεμονοδάσος', 'Κοσμάς Πολίτης', '9786185469399-kosmas-poliths-grammata-24-lemonodasos'],
  ['Νυχτερινό δελτίο', 'Πέτρος Μάρκαρης', '9786188460157-petros-markarhs-keimena-nuxterino-deltio'],
  ['Βαμμένα κόκκινα μαλλιά', 'Κώστας Μουρσελάς', '9789601645490-kostas-mourselas-patakhs-bammena-kokkina-mallia'],
  ['Μάρτυς μου ο Θεός', 'Μάκης Τσίτας', '9786180322965-makhs-tsitas-metaixmio-martus-mou-o-theos'],
  ['Το νούμερο 31328', 'Ηλίας Βενέζης', '9789600517132-hlias-benezhs-estia-to-noumero-31328-epeteiakh-monotonikh-ekdosh'],
  ['Ματωμένα χώματα', 'Διδώ Σωτηρίου', '9789600438031-dido-sothriou-kedros-matomena-xomata-xartodeth-ekdosh'],
  ['Λωξάντρα', 'Μαρία Ιορδανίδου', '9789600501384-maria-iordanidou-estia-loxadra'],
  ['Στου Χατζηφράγκου', 'Κοσμάς Πολίτης', '9789600505375-kosmas-poliths-estia-stou-xajhfragou-ta-saradaxrona-mias-xamenhs-politeias'],
  ['Το αμάρτημα της μητρός μου', 'Γεώργιος Βιζυηνός', '9786185727239-m-georgios-bizuhnos-ekdotikh-ANIMA-to-amarthma-ths-mhtros-mou'],
  ['Ο Χριστός ξανασταυρώνεται', 'Νίκος Καζαντζάκης', '9786182202029-nikos-kazadzakhs-dioptra-o-xristos-xanastafronetai-epeteiakh-sklhrodeth-ekdosh'],
  ['Το λάθος', 'Αντώνης Σαμαράκης', '9786180103106-adonhs-samarakhs-psuxogios-to-lathos'],
  ['Το κιβώτιο', 'Άρης Αλεξάνδρου', '9789600401653-arhs-alexandrou-kedros-to-kibotio'],
  ['Παραμύθι χωρίς όνομα', 'Πηνελόπη Δέλτα', '9789605696948-s-phneloph-delta-papadopoulos-paramuthi-xoris-onoma'],
  ['Το Άξιον Εστί', 'Οδυσσέας Ελύτης', '9789607233462-odusseas-nobel-1979-eluths-ikaros-to-axion-esti'],
  ['Οι πύλες της φωτιάς', 'Στίβεν Πρέσφιλντ', '9789601600611-stiben-presfild-patakhs-oi-pules-ths-fotias-ena-epiko-muthistorhma-gia-th-maxh-ton-thermopulon'],
  ['Το τραγούδι του Αχιλλέα', 'Μάντλιν Μίλερ', '9789606536830-madlin-miler-dioptra-to-tragoudi-tou-axillea-epeteiakh-ekdosh'],
  ['Ο τελευταίος πειρασμός', 'Νίκος Καζαντζάκης', '9786182202036-nikos-kazadzakhs-dioptra-o-teleftaios-peirasmos-epeteiakh-sklhrodeth-ekdosh'],
  ['Η Πάπισσα Ιωάννα', 'Εμμανουήλ Ροΐδης', '9789600505399-emmanouhl-roidhs-estia-h-papissa-ioanna'],
  ['Στον καιρό του Βουλγαροκτόνου', 'Πηνελόπη Δέλτα', '9789602391068-s-phneloph-delta-malliarhs-ton-kairo-tou-boulgaroktonou'],
  ['Το όνομα του ρόδου', 'Ουμπέρτο Έκο', '9789604960729-ouberto-eko-psuxogios-to-onoma-tou-rodou'],
  ['Το άρωμα', 'Πάτρικ Ζίσκιντ', '9789607021038-patrik-ziskid-psuxogios-to-aroma'],
  ['Περηφάνια και προκατάληψη', 'Τζέιν Όστεν', '9789602084304-jein-ostin-s-i-zaxaropoulos-perhfania-kai-prokatalhpsh'],
  ['Ο κόμης Μοντεχρήστος', 'Αλέξανδρος Δουμάς', '9789600120813-alexandros-pateras-doumas-GUTENBERG-o-komhs-modexristos-protos-tomos'],
  ['Ο μεγάλος Γκάτσμπι', 'Φ. Σκοτ Φιτζέραλντ', '9789605050238-fransis-skot-fijerald-agra-o-megalos-gatsbu'],
  ['Το ημερολόγιο της Άννας Φρανκ', 'Άννα Φρανκ', '9789602080573-anna-frank-s-i-zaxaropoulos-to-hmerologio-ths-annas-frank'],
  ['Η υπέροχη φίλη μου', 'Έλενα Φεράντε', '9789601667850-elena-ferade-patakhs-h-uperoxh-filh-mou-h-tetralogia-ths-napolhs-proto-biblio'],
  ['Νορβηγικό δάσος', 'Χαρούκι Μουρακάμι', '9789604966530-xarouki-mourakami-psuxogios-norbhgiko-dasos'],
  ['1Q84', 'Χαρούκι Μουρακάμι', '9789604966547-xarouki-mourakami-psuxogios-1Q84-proto-biblio'],
  ['Φαρενάιτ 451', 'Ρέι Μπράντμπερι', '9789605050252-rei-bradberi-agra-farenait-451'],
  ['Θαυμαστός καινούργιος κόσμος', 'Άλντους Χάξλεϊ', '9789607014993-aldous-xaxlei-medousa-thafmastos-kainourgios-kosmos'],
  ['Η αυλή των θαυμάτων', 'Ιάκωβος Καμπανέλλης', '9789600402407-iakobos-kabanellhs-kedros-theatro-protos-tomos-h-ebdomh-mera-ths-dhmiourgias-h-aflh-ton-thafmaton-h-hlikia-ths-nuxtas'],
  ['Αντιγόνη', 'Σοφοκλής', '9786182310229-sofoklhs-bakxikon-sofoklhs-adigonh'],
  ['Μήδεια', 'Ευριπίδης', '9789600517705-efripidhs-estia-efripidhs-troades-mhdeia'],
  ['Λυσιστράτη', 'Αριστοφάνης', '9789600242911-aristofanhs-papazhshs-aristofanhs-lusistrath'],
  ['Απολογία Σωκράτους', 'Πλάτων', '9789601604121-platon-patakhs-platonos-apologia-sokratous'],
  ['Άμλετ', 'Ουίλιαμ Σαίξπηρ', '9789601910390-goiliam-sexpir-grammata-ellhnika-amlet-apada-saixphr-13'],
  ['Δράκουλας', 'Μπραμ Στόκερ', '9786180315400-bram-stoker-metaixmio-drakoulas'],
  ['Logicomix', 'Απόστολος Δοξιάδης, Χρίστος Παπαδημητρίου', '9789608399679-x-xristos-papadhmhtriou-ikaros-LOGICOMIX'],
  ['Σολάρις', 'Στανισλάβ Λεμ', '9789608350021-stanislab-lem-potamos-solaris'],
  ['Η μηχανή του χρόνου', 'Χ. Τζ. Ουέλς', '9786180308518-xerbert-jorj-ouels-metaixmio-h-mhxanh-tou-xronou'],
  ['Ασκητική', 'Νίκος Καζαντζάκης', '9786182201350-nikos-kazadzakhs-dioptra-askhtikh-nea-xartodeth-ekdosh'],
  ['Αν ηταν ολα αλλιως', 'Αλκυόνη Παπαδάκη', '9786182200407-alkuonh-papadakh-dioptra-an-htan-ola-allios'],
  ['Ατίμωση', 'J. M. Coetzee', '9786182207666-m-jon-koutsi-dioptra-atimosh'],
  ['Αύριο, μια άλλη χώρα', 'Σώτη Τριανταφύλλου', '9789601632407-soth-triadafullou-patakhs-afrio-mia-allh-xora'],
  ['Γιαβόλ!', 'Γιώργος Χαρβαλιάς', '9789606357879-giorgos-xarbalias-pedio-giabol-sklhrodeth-ekdosh-aima-lhthh-kai-upoteleia-h-agnosth-ellhnogermanikh-istoria-4h-ebloutismenh-ekdosh'],
  ['Γράμμα από την Αλάσκα', 'Σώτη Τριανταφύλλου', '9789601661933-soth-triadafullou-patakhs-gramma-apo-thn-alaska'],
  ['Δράκος στο χιόνι', 'Καίτη Οικονόμου', '9786180130546-kaith-oikonomou-psuxogios-drakos-sto-xioni'],
  ['Ένα παιδί μετράει τ άστρα', 'Lountemis, Menelaos', '9789601660301-menelaos-loudemhs-patakhs-ena-paidi-metraei-t-astra'],
  ['Έρως, θέρος, πόλεμος', 'Ευγενία Φακίνου', '9789600372977-efgenia-fakinou-kastanioths-eros-theros-polemos'],
  ['Ευγενία Γκραντέ', 'Honoré de Balzac', '9786185644086-onore-de-balzak-s-i-zaxaropoulos-efgenia-grade'],
  ['Η Αλίκη στη χώρα των θαυμάτων', 'Lewis Carroll', '9786182363539-LEWIS-h-alikh-sth-xora-ton-thafmaton'],
  ['Η Αλίκη στη χώρα των μαρμάρων', 'Άλκη Ζέη', '9789605665173-alkh-zeh-metaixmio-h-alikh-sth-xora-ton-marmaron'],
  ['Η γιορτή του τράγου', 'Μάριο Βάργκας Λιόσα', '9789600375428-MARIO-h-giorth-tou-tragou-sklhrodeth-ekdosh'],
  ['Η εφεύρεση του Μορέλ', 'Adolfo Bioy Casares', '9789601620091-kasares-adolfo-biou-patakhs-h-efefresh-tou-morel'],
  ['Η θεία Τούλα', 'Miguel de Unamuno', '9789609568289-migel-de-ounamouno-kalligrafos-h-theia-toula'],
  ['Η Κωνσταντίνα και οι αράχνες της', 'Άλκη Ζέη', '9789605011529-alkh-zeh-metaixmio-h-konstadina-kai-oi-araxnes-ths-QR-CODE'],
  ['Η Λέσχη Φόνων της Πέμπτης', 'Richard Osman', '9786180138320-ritsard-osman-psuxogios-h-lesxh-fonon-ths-pebths'],
  ['Η Μόμο', 'Michael Ende', '9789607021014-mixael-ede-psuxogios-h-momo'],
  ['Η μωβ ομπρέλα', 'Άλκη Ζέη', '9789605011512-alkh-zeh-metaixmio-h-mob-obrela'],
  ['Η φυγή', 'Σώτη Τριανταφύλλου', '9789601660943-soth-triadafullou-patakhs-h-fugh'],
  ['Ηλέκτρα', 'Διδώ Σωτηρίου', '9789600444902-dido-sothriou-kedros-hlektra-apo-thn-aneth-zoh-sthn-upertath-thusia-gia-to-lao-kai-thn-patrida'],
  ['Θα σε ξεχνάω κάθε μέρα', 'Βασίλης Αλεξάκης', '9786180306002-basilhs-alexakhs-metaixmio-tha-se-xexnao-kathe-mera'],
  ['Θάνατος το ξημέρωμα', 'Σώτη Τριανταφύλλου', '9789607771759-soth-triadafullou-ianos-thanatos-to-xhmeroma'],
  ['Κρατύλος', 'Plato', '9789600115376-platon-GUTENBERG-kratulos-h-peri-orthothtos-onomaton-logikos'],
  ['Λος Άντζελες', 'Σώτη Τριανταφύλλου', '9786180710229-soth-triadafullou-patakhs-los-adzeles-ekdosh-2024-odhgodas-sth-notia-kalifornia'],
  ['Λουλούδια', 'Ευγενία Φακίνου', '9789600443912-efgenia-fakinou-kedros-frouta-laxanika-louloudia-agrioloulouda-kai-botana'],
  ['Μέσα στις φλόγες', 'Διδώ Σωτηρίου', '9789600401462-dido-sothriou-kedros-mesa-stis-floges'],
  ['Μια Κυριακή του Απρίλη', 'Άλκη Ζέη', '9786180337112-alkh-zeh-metaixmio-mia-kuriakh-tou-aprilh'],
  ['Μοιρολόι για τον Ιγνάθιο Σάντσεθ Μεχίας', 'Φεδερίκο Γκαρσία Λόρκα', '9789601686905-federiko-garthia-lorka-patakhs-moiroloi-gia-ton-ignathio-sadseth-mexias-me-lithografies-DALI-kai-PICASSO'],
  ['Ο Άγιος της μοναξιάς', 'Ιωάννα Καρυστιάνη', 'ioanna-karustianh-kastanioths-o-agios-ths-monaxias'],
  ['Ο αναρχικός τραπεζίτης', 'Φερνάντο Πεσσόα', '9789600117981-fernado-pesoa-GUTENBERG-o-anarxikos-trapeziths'],
  ['Ο δράκος της Πρέσπας Ι', 'Ιωάννα Μπουραζοπούλου', '9789600358209-ioanna-bourazopoulou-kastanioths-h-koilada-ths-lasphs-o-drakos-ths-prespas-1'],
  ['Ο έρωτας στα χρόνια της χολέρας', 'Γκαμπριέλ Γκαρσία Μάρκες', '9786180130782-gabriel-garsia-markes-psuxogios-o-erotas-sta-xronia-ths-xoleras'],
  ['Ο ήρωας', 'Baltasar Gracián y Morales', '9786185400064-baltasar-grathian-opera-o-hroas'],
  ['Ο κύριος Ουλτραμέρ', 'Ευγενία Φακίνου', '9789600373370-efgenia-fakinou-kastanioths-o-kurioso-oultramer-sklhrodeth-ekdosh'],
  ['Ο Πλατέρο κι εγώ', 'Juan Ramón Jiménez', 'xouan-ramon-ximeneth-difros-o-platero-ki-ego'],
  ['Ο υπόγειος ουρανός', 'Σώτη Τριανταφύλλου', '9789601632032-soth-triadafullou-patakhs-o-upogeios-ouranos'],
  ['Οι επισκέπτες', 'Διδώ Σωτηρίου', '9789600401240-dido-sothriou-kedros-oi-episkeptes'],
  ['Οι στίχοι του καπετάνιου', 'Pablo Neruda', '9786188437128-pablo-nerouda-turfh-oi-stixoi-tou-kapetaniou'],
  ['ΠΑΡΑΨΥΧΟΛΟΓΙΑ: ΜΥΘΟΣ Ή ΠΡΑΓΜΑΤΙΚΟΤΗΤΑ;', 'Μπάμπης Δερμιτζάκης', 'babhs-dermijakhs-thumari-parapsuxologia-muthos-h-pragmatikothta-eisagogh-sthn-ermhneia-ton-parapsuxikon-fainomenon'],
  ['Περσινή αρραβωνιαστικιά', 'Zyranna Zatelē', '9789600356151-zuranna-zatelh-kastanioths-persinh-arraboniastikia'],
  ['Ποιήματα', 'Μάτση Χατζηλαζάρου', '9789605722449-matsh-xajhlazarou-ikaros-poihmata-1944-1985'],
  ['Ποιήματα (1941-1974)', 'Άρης Αλεξάνδρου', '9789601682327-arhs-poihmata-1941-1974'],
  ['Προς τ\' άστρα', 'Παύλος Καστανάς', '9786181000855-paflos-pros-t-astra-nea-enhmeromenh-kai-subhromenh-ekdosh'],
  ['Σάββατο βράδυ στην άκρη της πόλης', 'Σώτη Τριανταφύλλου', '9789601631981-soth-triadafullou-patakhs-sabbato-bradu-sthn-akrh-ths-polhs'],
  ['ΣΙΝΤΑΡΤΑ', 'Hermann Hesse', '9786182209615-erman-x-xerman-ese-dioptra-sidarta'],
  ['Σκέψου Σαν Θεός', 'Arnold Hermann', '9789605363710-arnold-xerman-enalios-skepsou-san-theos-puthagoras-kai-parmenidhs-oi-aparxes-ths-filosofias'],
  ['Στο Κουρδιστάν', 'Ευγενία Φακίνου', '9789600410709-efgenia-fakinou-kedros-sto-kourdistan'],
  ['Στον τρίτο βράχο από τον Ήλιο', 'Δημήτρης Νανόπουλος', '9789601660158-dhmhtrios-nanopoulos-patakhs-ston-trito-braxo-apo-ton-hlio-mia-zoh-h-episthmh-ki-alla-parallhla-subada'],
  ['Τα Ελληνάκια', 'Ευγενία Φακίνου', '9789600435009-efgenia-fakinou-kedros-ta-ellhnakia-sklhrodeth-ekdosh'],
  ['Τα παπούτσια του Αννίβα', 'Άλκη Ζέη', '9786180337129-alkh-zeh-metaixmio-ta-papoutsia-tou-anniba-xartodeth-ekdosh'],
  ['Τέταρτη πτέρυγα', 'Rebecca Yarros', '9786182208618-rebeka-giarros-dioptra-tetarth-pteruga-xartodeth-ekdosh-The-empyrean-1'],
  ['Τι είδε η γυναίκα του Λωτ;', 'Ιωάννα Μπουραζοπούλου', '9789600374414-ioanna-ti-eide-h-gunaika-tou-lot-8h-xartodeth-ekdosh'],
  ['Το Καλοκαίρι', 'Ευγενία Φακίνου', '9789600450606-efgenia-fakinou-kedros-to-kalokairi-xartodeth-ekdosh'],
  ['Το μηδέν και το άπειρο', 'Arthur Koestler', '9789601658568-arthour-kestler-patakhs-to-mhden-kai-to-apeiro'],
  ['Το ποδήλατο του Λεονάρντο', 'Paco Ignacio Taibo II', '9789605054625-ii-pako-ignasio-taibo-agra-to-podhlato-tou-leonardo'],
  ['Το σπήλαιο των ιδεών', 'Manuel Vázquez Montalbán', '9789601685069-xose-karlos-somotha-patakhs-to-sphlaio-ton-ideon'],
  ['Το σπήλαιο των ιδεών', 'José Carlos Somoza Ortega', '9789601685069-xose-karlos-somotha-patakhs-to-sphlaio-ton-ideon'],
  ['Το τελευταίο τσιγάρο', 'Λένα Μαντά', '9786180157314-lena-mada-psuxogios-to-teleftaio-tsigaro'],
  ['Το υπόγειο', 'Фёдор Михайлович Достоевский', '9786185673130-fiodor-dostogiefski-erma-shmeioseis-apo-to-upogeio'],
  ['Το Φθινόπωρο', 'Ευγενία Φακίνου', '9789600450613-efgenia-fakinou-kedros-to-fthinoporo-xartodeth-ekdosh'],
  ['Του έρωτα και της σκιάς', 'Isabel Allende', '9786180128970-izabel-aliede-psuxogios-tou-erota-kai-ths-skias'],
  ['Τώρα να δούμε εσείς τι θα κάνετε', 'Κατερίνα Γώγου', '9789600359886-katerina-gogou-kastanioths-tora-na-doume-eseis-ti-tha-kanete-poihmata-1978-2002-xartodeth-ekdosh'],
  ['Φουέντε Οβεχούνα', 'Lope de Vega', '9786188550926-lope-de-bega-theatro-ethniko-fouede-obexouna'],
  ['Φρούτα', 'Ευγενία Φακίνου', '9789600443912-efgenia-fakinou-kedros-frouta-laxanika-louloudia-agrioloulouda-kai-botana'],
  ['Χίλιες ανάσες', 'Ιωάννα Καρυστιάνη', '9789600372625-ioanna-karustianh-kastanioths-xilies-anases-xartodeth-ekdosh'],
];

/** E-books και audiobooks: [τίτλος, συγγραφέας, μορφή, site, διεύθυνση] */
export const DIGITAL = [
  ['Η Φόνισσα', 'Αλέξανδρος Παπαδιαμάντης', 'ebook', 'Ανοικτή Βιβλιοθήκη', 'https://www.openbook.gr/fonissa-alexandros-papadiamantis/'],
  ['Ο ζητιάνος', 'Ανδρέας Καρκαβίτσας', 'ebook', 'Ανοικτή Βιβλιοθήκη', 'https://www.openbook.gr/o-zitianos/'],
  ['Η λυγερή', 'Ανδρέας Καρκαβίτσας', 'ebook', 'Ανοικτή Βιβλιοθήκη', 'https://www.openbook.gr/i-ligeri/'],
  ['Η τιμή και το χρήμα', 'Κωνσταντίνος Θεοτόκης', 'ebook', 'Ανοικτή Βιβλιοθήκη', 'https://www.openbook.gr/i-timi-kai-to-xrima/'],
  ['Το αμάρτημα της μητρός μου', 'Γεώργιος Βιζυηνός', 'ebook', 'Ανοικτή Βιβλιοθήκη', 'https://www.openbook.gr/to-amartima-tis-mitros-mou/'],
  ['Η Πάπισσα Ιωάννα', 'Εμμανουήλ Ροΐδης', 'ebook', 'Ανοικτή Βιβλιοθήκη', 'https://www.openbook.gr/papissa-ioanna/'],
  ['Τα μυστικά του βάλτου', 'Πηνελόπη Δέλτα', 'ebook', 'Ανοικτή Βιβλιοθήκη', 'https://www.openbook.gr/sta-mystika-toy-valtoy/'],
  ['Αντιγόνη', 'Σοφοκλής', 'ebook', 'Ανοικτή Βιβλιοθήκη', 'https://www.openbook.gr/antigoni-sofoklis/'],
  ['Μήδεια', 'Ευριπίδης', 'ebook', 'Ανοικτή Βιβλιοθήκη', 'https://www.openbook.gr/mideia-eyripidis/'],
  ['Λυσιστράτη', 'Αριστοφάνης', 'ebook', 'Ανοικτή Βιβλιοθήκη', 'https://www.openbook.gr/lysistrati/'],
  ['Απολογία Σωκράτους', 'Πλάτων', 'ebook', 'Ανοικτή Βιβλιοθήκη', 'https://www.openbook.gr/i-apologia-toy-sokrati/'],
  ['ΣΥΜΠΟΣΙΟΝ', 'Πλάτων', 'ebook', 'Ανοικτή Βιβλιοθήκη', 'https://www.openbook.gr/symposion-platonas-metafrasi/'],
  ['Θάνατος παλικαριού', 'Κωστής Παλαμάς', 'ebook', 'Ανοικτή Βιβλιοθήκη', 'https://www.openbook.gr/thanatos-pallikarioy/'],
  ['Άμλετ', 'Ουίλιαμ Σαίξπηρ', 'ebook', 'Ανοικτή Βιβλιοθήκη', 'https://www.openbook.gr/amletos-metafrasi-polyla/'],
  ['ὨΙδαί', 'Andreas Kalvos', 'ebook', 'Ανοικτή Βιβλιοθήκη', 'https://www.openbook.gr/lyra-ta-lyrika/'],
  ['Ορθοκωστά', 'Θανάσης Βαλτινός', 'ebook', 'Ηλεκτρονικό Αναγνωστήριο', 'https://ereading.nlg.gr/el/all-books-el/ebook-7-book'],
  ['Συγχώρεση', 'Σώτη Τριανταφύλλου', 'ebook', 'Ηλεκτρονικό Αναγνωστήριο', 'https://ereading.nlg.gr/el/all-books-el/ebook-2997-book'],
  ['Για την αγάπη της γεωμετρίας', 'Σώτη Τριανταφύλλου', 'ebook', 'Ηλεκτρονικό Αναγνωστήριο', 'https://ereading.nlg.gr/el/all-books-el/ebook-2721-book'],
  ['Τρελαντώνης', 'Πηνελόπη Δέλτα', 'ebook', 'Ηλεκτρονικό Αναγνωστήριο', 'https://ereading.nlg.gr/el/all-books-el/ebook-176-book'],
  ['Η Αλίκη στη χώρα των θαυμάτων', 'Lewis Carroll', 'ebook', 'Ηλεκτρονικό Αναγνωστήριο', 'https://ereading.nlg.gr/el/all-books-el/ebook-2943-book'],
  ['Βίος και πολιτεία του Αλέξη Ζορμπά', 'Νίκος Καζαντζάκης', 'ebook', 'Bookvoice', 'https://bookvoice.gr/ebooks/b777e366-a379-4ae7-aa76-38b3c327e7e8'],
  ['Ο Χριστός ξανασταυρώνεται', 'Νίκος Καζαντζάκης', 'ebook', 'Bookvoice', 'https://bookvoice.gr/ebooks/b94e7564-b710-4146-9403-af001eb98a40'],
  ['Ο Καπετάν Μιχάλης', 'Νίκος Καζαντζάκης', 'ebook', 'Bookvoice', 'https://bookvoice.gr/ebooks/a4ceff76-405d-4d52-9c13-95bb660591f5'],
  ['Το τραγούδι του Αχιλλέα', 'Μάντλιν Μίλερ', 'ebook', 'Bookvoice', 'https://bookvoice.gr/ebooks/c5e10d52-7c8c-4976-b22a-e810c9904cdd'],
  ['Λύκε, λύκε, είσαι εδώ;', 'M. J. Arlidge', 'ebook', 'Bookvoice', 'https://bookvoice.gr/ebooks/1a8b9a70-77d0-4820-93dc-03a608e563ae'],
  ['Σημείο μηδέν', 'Jørn Lier Horst, Thomas Enger', 'ebook', 'Bookvoice', 'https://bookvoice.gr/ebooks/d0f4b151-851b-487a-9912-d38a77d69e91'],
  ['Αν ηταν ολα αλλιως', 'Αλκυόνη Παπαδάκη', 'ebook', 'Bookvoice', 'https://bookvoice.gr/ebooks/768332b8-3d8f-442b-bc16-6e697aacb0f7'],
  ['Τέταρτη πτέρυγα', 'Rebecca Yarros', 'ebook', 'Bookvoice', 'https://bookvoice.gr/ebooks/5797d5ef-ff95-4a58-92b1-5f97fcea3960'],
  ['Ο αναρχικός τραπεζίτης', 'Φερνάντο Πεσσόα', 'ebook', 'Bookvoice', 'https://bookvoice.gr/ebooks/468ed3e4-f959-4de7-a3e7-b3838ab6f069'],
  ['Το υπόγειο', 'Фёдор Михайлович Достоевский', 'ebook', 'Bookvoice', 'https://bookvoice.gr/ebooks/513e6c49-5095-4289-b255-5e1b29000726'],
  ['Δράκουλας', 'Μπραμ Στόκερ', 'ebook', 'Bookvoice', 'https://bookvoice.gr/ebooks/58ff5f3a-c416-465c-b8f7-8d4b56ccf98d'],
  ['Η Φόνισσα', 'Αλέξανδρος Παπαδιαμάντης', 'audio', 'Ανοικτή Βιβλιοθήκη', 'https://www.openbook.gr/i-fonissa-katina-paxinoy/'],
  ['Τα ρόδιν᾿ ακρογιάλια', 'Αλέξανδρος Παπαδιαμάντης', 'audio', 'Ανοικτή Βιβλιοθήκη', 'https://www.openbook.gr/ta-rodina-akrogialia/'],
  ['Τρελαντώνης', 'Πηνελόπη Δέλτα', 'audio', 'Ανοικτή Βιβλιοθήκη', 'https://www.openbook.gr/trelantonis/'],
  ['Στον καιρό του Βουλγαροκτόνου', 'Πηνελόπη Δέλτα', 'audio', 'Ανοικτή Βιβλιοθήκη', 'https://www.openbook.gr/ton-kairo-tou-voulgaroktonou/'],
  ['Παραμύθι χωρίς όνομα', 'Πηνελόπη Δέλτα', 'audio', 'Ανοικτή Βιβλιοθήκη', 'https://www.openbook.gr/paramythi-xoris-onoma/'],
  ['Η μηχανή του χρόνου', 'Χ. Τζ. Ουέλς', 'audio', 'Ανοικτή Βιβλιοθήκη', 'https://www.openbook.gr/i-michani-toy-chronoy/'],
  ['Η Φόνισσα', 'Αλέξανδρος Παπαδιαμάντης', 'audio', 'Bookvoice', 'https://bookvoice.gr/audiobooks/bb70e495-9b81-4ea4-897f-d28bd7bd6f4d'],
  ['Ο Χριστός ξανασταυρώνεται', 'Νίκος Καζαντζάκης', 'audio', 'Bookvoice', 'https://bookvoice.gr/audiobooks/79bd04d8-7b62-45cd-bc5a-03a8e6b681d4'],
  ['Ο Καπετάν Μιχάλης', 'Νίκος Καζαντζάκης', 'audio', 'Bookvoice', 'https://bookvoice.gr/audiobooks/7de38427-491b-42b9-9235-e7ff266356d5'],
  ['Ασκητική', 'Νίκος Καζαντζάκης', 'audio', 'Bookvoice', 'https://bookvoice.gr/audiobooks/940fc57c-f90f-4b77-9095-8a3c5461f2ce'],
  ['Ο τελευταίος πειρασμός', 'Νίκος Καζαντζάκης', 'audio', 'Bookvoice', 'https://bookvoice.gr/audiobooks/9e19fec9-d5f0-4239-b490-054a9f50f6f6'],
  ['Αναφορά στον Γκρέκο', 'Νίκος Καζαντζάκης', 'audio', 'Bookvoice', 'https://bookvoice.gr/audiobooks/5b59fe85-e68f-4f2e-84c9-35f4f0e23bac'],
  ['Γιούγκερμαν', 'Μ. Καραγάτσης', 'audio', 'Bookvoice', 'https://bookvoice.gr/audiobooks/84b3b6c8-b2d7-49f7-9098-62f12adfcf91'],
  ['Η μεγάλη χίμαιρα', 'Μ. Καραγάτσης', 'audio', 'Bookvoice', 'https://bookvoice.gr/audiobooks/52eb6c3c-823f-4f4f-bbfb-432760f8f43d'],
  ['Το εργοστάσιο των μολυβιών', 'Σώτη Τριανταφύλλου', 'audio', 'Bookvoice', 'https://bookvoice.gr/audiobooks/0306c584-c12a-4071-a943-11b71fb42679'],
  ['Ο μεγάλος περίπατος του Πέτρου', 'Άλκη Ζέη', 'audio', 'Bookvoice', 'https://bookvoice.gr/audiobooks/69de849c-cad1-45cf-854c-261259ab1386'],
  ['Η Κωνσταντίνα και οι αράχνες της', 'Άλκη Ζέη', 'audio', 'Bookvoice', 'https://bookvoice.gr/audiobooks/7cda36ad-583e-4d1f-ae67-50218b666dca'],
  ['Το καπλάνι της βιτρίνας', 'Άλκη Ζέη', 'audio', 'Bookvoice', 'https://bookvoice.gr/audiobooks/921926c1-8eff-4f75-84dc-91c63e7cffb1'],
  ['Η αρραβωνιαστικιά του Αχιλλέα', 'Άλκη Ζέη', 'audio', 'Bookvoice', 'https://bookvoice.gr/audiobooks/4f0ca3e1-937b-4e5c-859b-98f52a4e945c'],
  ['Μεσάνυχτα στη Βιβλιοθήκη', 'Matt Haig', 'audio', 'Bookvoice', 'https://bookvoice.gr/audiobooks/11fdc721-f314-4ccb-98cb-23dc4e83eb0c'],
  ['Η γιατρίνα', 'Paschalia Traulou', 'audio', 'Bookvoice', 'https://bookvoice.gr/audiobooks/dd60be62-06dc-4448-ad02-72e8e7b83fb7'],
  ['Ο μεγάλος Γκάτσμπι', 'Φ. Σκοτ Φιτζέραλντ', 'audio', 'Bookvoice', 'https://bookvoice.gr/audiobooks/9838c30b-5506-4a61-b86c-3858354b3f87'],
  ['Δράκουλας', 'Μπραμ Στόκερ', 'audio', 'Bookvoice', 'https://bookvoice.gr/audiobooks/768a88fd-b1ac-4593-8a9b-4e1c63df8441'],
  ['Περηφάνια και προκατάληψη', 'Τζέιν Όστεν', 'audio', 'Bookvoice', 'https://bookvoice.gr/audiobooks/744e47e0-348e-411f-a7f6-1e44b2b914aa'],
  ['ΣΙΝΤΑΡΤΑ', 'Hermann Hesse', 'audio', 'Bookvoice', 'https://bookvoice.gr/audiobooks/884fdf21-0372-45d9-aad5-acfd7844967a'],
  ['Το αμάρτημα της μητρός μου', 'Γεώργιος Βιζυηνός', 'audio', 'Bookvoice', 'https://bookvoice.gr/audiobooks/702d3ff0-bf68-4fa2-8463-a36cc220c4a5'],
  ['Παραμύθι χωρίς όνομα', 'Πηνελόπη Δέλτα', 'audio', 'Bookvoice', 'https://bookvoice.gr/audiobooks/4e5f230b-084a-478b-b442-daf72b531e2a'],
  ['Μικρά πράγματα σαν κι αυτά', 'Claire Keegan', 'audio', 'Bookvoice', 'https://bookvoice.gr/audiobooks/b626ffa1-5855-44ad-affd-1c3ecd75f984'],
  ['Τέταρτη πτέρυγα', 'Rebecca Yarros', 'audio', 'Bookvoice', 'https://bookvoice.gr/audiobooks/df4878ba-40b7-4600-8449-9e821850eb5f'],
  ['Λιγες και Μια Νύχτες', 'Ισίδωρος Ζουργός', 'audio', 'Bookvoice', 'https://bookvoice.gr/audiobooks/877bfbab-4bff-4eb0-993a-362b730b7fd0'],
  ['Η Αλίκη στη χώρα των θαυμάτων', 'Lewis Carroll', 'audio', 'Bookvoice', 'https://bookvoice.gr/audiobooks/ad792973-7f1b-4b2e-990a-d618c1e8df91'],
  ['Το ημερολόγιο της Άννας Φρανκ', 'Άννα Φρανκ', 'audio', 'Bookvoice', 'https://bookvoice.gr/audiobooks/1f000d0a-cabc-44b0-b4a9-fe3984e26f38'],
  ['Ο ζητιάνος', 'Ανδρέας Καρκαβίτσας', 'audio', 'Bookvoice', 'https://bookvoice.gr/audiobooks/b40689dc-9f42-47f6-ac72-176ff24c6220'],
  ['Η υπέροχη φίλη μου', 'Έλενα Φεράντε', 'audio', 'Bookvoice', 'https://bookvoice.gr/audiobooks/7026a197-ef64-4066-93da-17abc8b6c42a'],
  ['1984', 'Τζορτζ Όργουελ', 'audio', 'Bookvoice', 'https://bookvoice.gr/audiobooks/edf8c85e-b8a2-4ddc-ab26-a6aa11244f60'],
  ['Ντιούν', 'Φρανκ Χέρμπερτ', 'audio', 'Bookvoice', 'https://bookvoice.gr/audiobooks/2346840a-2743-4ca7-9379-6ba9a662e2ae'],
  ['ΣΥΜΠΟΣΙΟΝ', 'Πλάτων', 'audio', 'Bookvoice', 'https://bookvoice.gr/audiobooks/ddba0f08-5739-4e18-8f96-30d2be05bee3'],
  ['Η μέθοδος αφήστε τους', 'Mel Robbins', 'audio', 'Bookvoice', 'https://bookvoice.gr/audiobooks/b7b0034f-ac8d-42fd-80df-9c09a938749f'],
  ['Εργαζόμενο αγόρι', 'Lena Divanē', 'audio', 'Bookvoice', 'https://bookvoice.gr/audiobooks/f7418be8-98f4-4bea-9ed2-dcaeba418eb3'],
  ['Ένα παιδί μετράει τ άστρα', 'Lountemis, Menelaos', 'audio', 'Bookvoice', 'https://bookvoice.gr/audiobooks/1d6170c6-ec85-4b90-800a-1029d5011ad0'],
  ['Ενάντια σε φρούρια και τείχη 1821', 'Γιώργος Μαργαρίτης', 'audio', 'Bookvoice', 'https://bookvoice.gr/audiobooks/399335e6-e10c-48b6-9ec2-57969c7b4730'],
  ['Το νούμερο 31328', 'Ηλίας Βενέζης', 'audio', 'JukeBooks', 'https://jukebooks.gr/audiobook/klasiki-logotechnia/to-noymero-31328-to-vivlio-tis-sklavias'],
  ['Η τιμή και το χρήμα', 'Κωνσταντίνος Θεοτόκης', 'audio', 'JukeBooks', 'https://jukebooks.gr/audiobook/klasiki-logotechnia/i-timi-kai-to-chrima'],
  ['Αιολική γη', 'Ηλίας Βενέζης', 'audio', 'JukeBooks', 'https://jukebooks.gr/audiobook/klasiki-logotechnia/aioliki-gi'],
  ['Η δασκάλα με τα χρυσά μάτια', 'Στράτης Μυριβήλης', 'audio', 'JukeBooks', 'https://jukebooks.gr/audiobook/klasiki-logotechnia/i-daskala-me-ta-chrysa-matia'],
  ['Περηφάνια και προκατάληψη', 'Τζέιν Όστεν', 'audio', 'JukeBooks', 'https://jukebooks.gr/audiobook/klasiki-logotechnia/yperifania-kai-prokatalipsi'],
  ['Το καπλάνι της βιτρίνας', 'Άλκη Ζέη', 'audio', 'JukeBooks', 'https://jukebooks.gr/audiobook/gia-efivous/to-kaplani-tis-vitrinas'],
  ['Τρελαντώνης', 'Πηνελόπη Δέλτα', 'audio', 'JukeBooks', 'https://jukebooks.gr/audiobook/gia-efivous/trelantonis'],
  ['Τα μυστικά του βάλτου', 'Πηνελόπη Δέλτα', 'audio', 'JukeBooks', 'https://jukebooks.gr/audiobook/gia-efivous/sta-mystika-toy-valtoy'],
  ['Απολογία Σωκράτους', 'Πλάτων', 'audio', 'JukeBooks', 'https://jukebooks.gr/audiobook/filosofia/apologia-sokratoys'],
  ['Η μηχανή του χρόνου', 'Χ. Τζ. Ουέλς', 'audio', 'JukeBooks', 'https://jukebooks.gr/audiobook/gia-efivous/i-michani-toy-chronoy'],
  ['Οι τρεις φωτιές', 'Άννα Γαλανού', 'audio', 'JukeBooks', 'https://jukebooks.gr/audiobook/sygchroni-logotechnia/oi-treis-foties'],
  ['Η μέθοδος αφήστε τους', 'Mel Robbins', 'audio', 'JukeBooks', 'https://jukebooks.gr/audiobook/aytoveltiosi/i-methodos-afiste-toys'],
  ['Ο Χάρι Πότερ και η Φιλοσοφική Λίθος', 'Τζ. Κ. Ρόουλινγκ', 'audio', 'JukeBooks', 'https://jukebooks.gr/audiobook/gia-efivous/o-chari-potter-kai-i-filosofiki-lithos'],
  ['Ο Χάρι Πότερ και η κάμαρα με τα μυστικά', 'Τζ. Κ. Ρόουλινγκ', 'audio', 'JukeBooks', 'https://jukebooks.gr/audiobook/gia-efivous/o-chari-poter-kai-i-kamara-me-ta-mystika'],
  ['Ο Χάρι Πότερ και το κύπελλο της φωτιάς', 'Τζ. Κ. Ρόουλινγκ', 'audio', 'JukeBooks', 'https://jukebooks.gr/audiobook/gia-efivous/o-chari-poter-kai-to-kipello-tis-fotias'],
  ['Ο Χάρι Πότερ και ο ημίαιμος πρίγκιψ', 'Τζ. Κ. Ρόουλινγκ, Ediciones Ediciones Rowling', 'audio', 'JukeBooks', 'https://jukebooks.gr/audiobook/gia-efivous/o-chari-potter-kai-o-imiaimos-prigkips'],
];
