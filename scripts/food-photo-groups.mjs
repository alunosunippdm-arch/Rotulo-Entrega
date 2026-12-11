import { createHash } from 'node:crypto';

export function normalize(text) {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

const translations = {
 morango:'strawberry',banana:'banana',maca:'apple',laranja:'orange fruit',uva:'grapes',pera:'pear',mamao:'papaya',manga:'mango',abacaxi:'pineapple',abacate:'avocado',limao:'lemon',tangerina:'tangerine',melancia:'watermelon',melao:'melon',goiaba:'guava',kiwi:'kiwifruit',pessego:'peach',ameixa:'plum',caju:'cashew fruit',acerola:'acerola',caqui:'persimmon',maracuja:'passion fruit',coco:'coconut',jabuticaba:'jabuticaba',jaca:'jackfruit',figo:'fig fruit',acai:'acai',amora:'blackberry',cereja:'cherry',framboesa:'raspberry',roma:'pomegranate',damasco:'apricot',nectarina:'nectarine',pinha:'sugar apple',pitanga:'surinam cherry',tamarindo:'tamarind',lima:'sweet lime',graviola:'soursop',carambola:'starfruit',cupuacu:'cupuacu',
 arroz:'rice',feijao:'beans',lentilha:'lentils',ervilha:'peas','grao de bico':'chickpeas',soja:'soybeans',aveia:'oats',milho:'corn',trigo:'wheat',centeio:'rye',cevada:'barley',quinoa:'quinoa',amaranto:'amaranth',farinha:'flour',farofa:'farofa',fuba:'cornmeal',cuscuz:'couscous',tapioca:'tapioca',pipoca:'popcorn',polenta:'polenta',angu:'polenta',
 alface:'lettuce',brocolis:'broccoli',couve:'collard greens','couve flor':'cauliflower',cenoura:'carrots',beterraba:'beetroot',batata:'potato',mandioca:'cassava',abobora:'pumpkin',abobrinha:'zucchini',berinjela:'eggplant',pepino:'cucumber',tomate:'tomato',cebola:'onion',alho:'garlic',chuchu:'chayote',repolho:'cabbage',espinafre:'spinach',rucula:'arugula',agriao:'watercress',acelga:'chard',vagem:'green beans',quiabo:'okra',pimentao:'bell pepper',cogumelo:'mushrooms',aspargo:'asparagus',palmito:'heart of palm',rabanete:'radish',inhame:'yam',cara:'yam',gengibre:'ginger',jilo:'scarlet eggplant',maxixe:'west indian gherkin',almeirao:'chicory',escarola:'escarole',mostarda:'mustard greens',salsa:'parsley',coentro:'coriander',cebolinha:'chives',manjericao:'basil',hortela:'mint',
 leite:'milk',iogurte:'yogurt',queijo:'cheese',ricota:'ricotta',requeijao:'cream cheese',manteiga:'butter',margarina:'margarine',nata:'cream',ovo:'egg',omelete:'omelette',
 carne:'meat',bife:'steak',frango:'chicken',galinha:'chicken',peru:'turkey meat',pato:'duck meat',coelho:'rabbit meat',peixe:'fish fillet',salmao:'salmon',sardinha:'sardines',atum:'tuna',tilapia:'tilapia',bacalhau:'cod fish',pescada:'hake fish',merluza:'hake fish',camarao:'shrimp',lagosta:'lobster',caranguejo:'crab',siri:'crab',lula:'squid',polvo:'octopus',mexilhao:'mussels',ostra:'oysters',linguica:'sausage',salsicha:'frankfurter sausage',presunto:'ham',apresuntado:'ham',mortadela:'mortadella',salame:'salami',bacon:'bacon',toucinho:'pork fat',torresmo:'pork cracklings',almondega:'meatballs',dobradinha:'tripe stew',hamburguer:'hamburger patty',
 pao:'bread',biscoito:'biscuits',bolacha:'biscuits',torrada:'toast',bolo:'cake',torta:'pie',pizza:'pizza',lasanha:'lasagna',macarrao:'pasta',massa:'pasta',nhoque:'gnocchi',canelone:'cannelloni',rondele:'rondelli pasta',ravioli:'ravioli',pastel:'brazilian pastel',coxinha:'coxinha',quibe:'kibbeh',esfirra:'sfiha',panqueca:'pancakes',crepe:'crepe',sufle:'souffle',risoto:'risotto',
 chocolate:'chocolate',bombom:'chocolate pralines',bala:'candy',chiclete:'chewing gum',pudim:'pudding',gelatina:'gelatin dessert',sorvete:'ice cream',picole:'ice pop',mousse:'mousse',sagu:'sago pudding',suspiro:'meringue',brigadeiro:'brigadeiro',beijinho:'coconut brigadeiro',pacoca:'pacoca candy',rapadura:'rapadura',mel:'honey',geleia:'jam',doce:'dessert',acucar:'sugar',adocante:'sweetener',
 cafe:'coffee',cha:'tea',suco:'fruit juice',refresco:'fruit drink',refrigerante:'soft drink',agua:'water glass',cerveja:'beer',vinho:'wine',cachaca:'cachaca',vodca:'vodka',rum:'rum',uisque:'whisky',conhaque:'brandy',licor:'liqueur',vitamina:'fruit smoothie',caldo:'broth',sopa:'soup',pure:'puree',mingau:'porridge',salada:'salad',sanduiche:'sandwich',molho:'sauce',oleo:'cooking oil',azeite:'olive oil',vinagre:'vinegar',sal:'salt',pimenta:'pepper spice',canela:'cinnamon',cravo:'cloves spice',noz:'nutmeg',castanha:'nuts',amendoim:'peanuts',amendoa:'almonds',avelã:'hazelnuts',gergelim:'sesame',linhaca:'flaxseed',chia:'chia seeds',semente:'seeds',granola:'granola',cereal:'breakfast cereal',cereais:'breakfast cereal',
};

function firstSegment(name) {
  let depth = 0;
  for (let i = 0; i < name.length; i++) {
    if ('(['.includes(name[i])) depth++;
    if (')]'.includes(name[i])) depth = Math.max(0, depth - 1);
    if (name[i] === ',' && depth === 0) return name.slice(0, i).trim();
  }
  return name.trim();
}

function preparation(name) {
  if (/\b(cru|crua|crus|cruas)\b/.test(name)) return ['cru', 'raw'];
  if (/\b(frit[oa]s?|fritura|milanesa)\b/.test(name)) return ['frito', 'fried'];
  if (/\b(grelhad[oa]s?)\b/.test(name)) return ['grelhado', 'grilled'];
  if (/\b(assad[oa]s?|forno)\b/.test(name)) return ['assado', 'roasted'];
  if (/\b(desidratad[oa]|passa|seco|seca)\b/.test(name)) return ['seco', 'dried'];
  if (/\b(em po|po,|farinha)\b/.test(name)) return ['po', 'powder'];
  if (/\b(enlatad[oa]|conserva)\b/.test(name)) return ['conserva', 'canned'];
  if (/\b(cozid[oa]s?|refogad[oa]s?|vapor)\b/.test(name)) return ['cozido', 'cooked'];
  if (/\bin natura\b/.test(name)) return ['fresco', 'fresh'];
  return ['apresentacao-geral', ''];
}

function describe(row) {
  const name = normalize(row.name);
  let head = normalize(firstSegment(row.name)).replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
  let [state, englishState] = preparation(name);
  let label = head;
  let query = '';
  let category = true;
  const word = head.split(' ')[0];

  if (/^papa\b/.test(head)) {
    const ingredient = /peixe/.test(head) ? 'peixe' : /frango/.test(head) ? 'frango' : /carne|figado/.test(head) ? 'carne' : /feijao/.test(head) ? 'feijao' : /fruta|banana|maca|mamao/.test(head) ? 'frutas' : 'vegetais';
    label = `papa infantil de ${ingredient}`; query = `baby food puree ${ingredient === 'carne' ? 'beef' : ingredient === 'frango' ? 'chicken' : ingredient === 'peixe' ? 'fish' : ingredient === 'frutas' ? 'fruit' : ingredient === 'feijao' ? 'beans' : 'vegetables'}`;
    state = 'pure'; englishState = '';
  } else if (word === 'carne') {
    const species = /suin|porco/.test(name) ? 'suína' : /frango|galinha|ave,/.test(name) ? 'de frango' : /ovina|cordeiro/.test(name) ? 'ovina' : /caprin|cabra/.test(name) ? 'caprina' : /bovina|boi|bufalo/.test(name) ? 'bovina' : 'animal';
    const cut = /figado/.test(name) ? 'fígado' : /moida/.test(name) ? 'moída' : /lingua/.test(name) ? 'língua' : /coracao/.test(name) ? 'coração' : /rim,/.test(name) ? 'rim' : /costela/.test(name) ? 'costela' : /lombo/.test(name) ? 'lombo' : /peito/.test(name) ? 'peito' : '';
    label = `carne ${species}${cut ? ` ${cut}` : ''}`;
    const meat = species === 'suína' ? 'pork' : species === 'de frango' ? 'chicken' : species === 'ovina' ? 'lamb' : species === 'caprina' ? 'goat meat' : species === 'bovina' ? 'beef' : 'meat';
    const cutEnglish = {'fígado':'liver','moída':'minced','língua':'tongue','coração':'heart',rim:'kidney',costela:'ribs',lombo:'loin',peito:'breast'}[cut] ?? '';
    query = `${meat} ${cutEnglish} ${englishState}`;
  } else if (word === 'peixe') {
    const match = name.match(/\b(salmao|sardinha|atum|tilapia|bacalhau|pescada|merluza)\b/);
    label = match ? match[1] : /agua doce/.test(name) ? 'peixe de água doce' : 'peixe';
    query = `${translations[label] ?? 'fish fillet'} ${englishState}`;
  } else if (/^salada\b/.test(head)) {
    const kind = /fruta/.test(name) ? 'frutas' : /macarrao|massa/.test(name) ? 'macarrão' : /batata/.test(name) ? 'batata' : /atum/.test(name) ? 'atum' : /frango/.test(name) ? 'frango' : /feijao|grao.de.bico|lentilha/.test(name) ? 'leguminosas' : 'vegetais';
    label = `salada de ${kind}`; query = `${{frutas:'fruit','macarrão':'pasta',batata:'potato',atum:'tuna',frango:'chicken',leguminosas:'beans',vegetais:'vegetable'}[kind]} salad`;
    state = 'salada'; englishState = '';
  } else if (/^sanduiche\b/.test(head)) {
    const kind = /hamburguer/.test(name) ? 'hambúrguer' : /frango/.test(name) ? 'frango' : /atum/.test(name) ? 'atum' : /salsicha/.test(name) ? 'salsicha' : /presunto/.test(name) ? 'presunto' : /ovo/.test(name) ? 'ovo' : /queijo/.test(name) ? 'queijo' : /carne/.test(name) ? 'carne' : 'vegetais';
    label = `sanduíche de ${kind}`; query = `${{'hambúrguer':'hamburger',frango:'chicken',atum:'tuna',salsicha:'hot dog',presunto:'ham',ovo:'egg',queijo:'cheese',carne:'beef',vegetais:'vegetable'}[kind]} sandwich`;
    state = 'sanduiche'; englishState = '';
  } else if (/^(sopa|sopa\/creme)\b/.test(head)) {
    const kind = /frango/.test(name) ? 'frango' : /peixe/.test(name) ? 'peixe' : /carne/.test(name) ? 'carne' : /feijao/.test(name) ? 'feijão' : /lentilha/.test(name) ? 'lentilha' : /ervilha/.test(name) ? 'ervilha' : 'vegetais';
    label = `sopa de ${kind}`; query = `${{frango:'chicken',peixe:'fish',carne:'beef','feijão':'beans',lentilha:'lentils',ervilha:'peas',vegetais:'vegetable'}[kind]} soup`;
    state = 'sopa'; englishState = '';
  } else {
    let base = translations[head] ?? translations[word];
    if (word === 'batata') {
      label = /doce/.test(name) ? 'batata doce' : /baroa|mandioquinha/.test(name) ? 'mandioquinha' : 'batata';
      base = label === 'batata doce' ? 'sweet potato' : label === 'mandioquinha' ? 'arracacha' : 'potato';
    } else if (word === 'arroz' && head === 'arroz') {
      label = /integral/.test(name) ? 'arroz integral' : /parboilizado/.test(name) ? 'arroz parboilizado' : 'arroz branco';
      base = label === 'arroz integral' ? 'brown rice' : label === 'arroz parboilizado' ? 'parboiled rice' : 'white rice';
    } else if (word === 'feijao') {
      label = /preto/.test(name) ? 'feijão preto' : /branco/.test(name) ? 'feijão branco' : /fradinho/.test(name) ? 'feijão fradinho' : 'feijão';
      base = label === 'feijão preto' ? 'black beans' : label === 'feijão branco' ? 'white beans' : label === 'feijão fradinho' ? 'black eyed peas' : 'beans';
    } else if (word === 'pao') {
      label = /queijo/.test(head) ? 'pão de queijo' : /sirio/.test(name) ? 'pão sírio' : /forma/.test(name) ? /integral/.test(name) ? 'pão de forma integral' : 'pão de forma' : head;
      base = label === 'pão de queijo' ? 'pao de queijo' : label === 'pão sírio' ? 'pita bread' : label === 'pão de forma integral' ? 'whole wheat bread' : label === 'pão de forma' ? 'sliced white bread' : 'bread';
    } else if (word === 'queijo') {
      const kind = name.match(/\b(minas|mucarela|parmesao|prato|coalho|cottage|cheddar|gouda|brie|gorgonzola|ricota|mascarpone)\b/);
      label = kind ? `queijo ${kind[1]}${kind[1] === 'minas' && /frescal/.test(name) ? ' frescal' : ''}` : 'queijo';
      base = label.replace('mucarela','mozzarella').replace('parmesao','parmesan').replace('queijo','cheese');
    } else if (word === 'leite') {
      const type = /humano/.test(name) ? 'humano' : /cabra/.test(name) ? 'cabra' : /bufala/.test(name) ? 'búfala' : /nan |nestogeno|formula/.test(name) ? 'fórmula infantil' : 'vaca';
      label = type === 'fórmula infantil' ? 'fórmula infantil' : `leite de ${type}`;
      base = type === 'humano' ? 'breast milk storage bottles' : type === 'cabra' ? 'goat milk' : type === 'búfala' ? 'buffalo milk' : type === 'fórmula infantil' ? 'infant formula powder' : 'milk';
    } else if (word === 'bebida') {
      label = /lactea/.test(name) ? 'bebida láctea' : /soja/.test(name) ? 'bebida de soja' : /alcool|alc[oó]ol/.test(name) ? 'bebida alcoólica' : /cafe/.test(name) ? 'café' : head;
      base = label === 'bebida láctea' ? 'dairy drink' : label === 'bebida de soja' ? 'soy milk' : label === 'bebida alcoólica' ? 'alcoholic drink' : label === 'café' ? 'coffee drink' : null;
    }
    if (word === 'biscoito' || word === 'bolacha') {
      const subtype = /wafer/.test(name) ? ['wafer','wafer biscuits'] : /rechead/.test(name) ? ['recheado','sandwich cookies'] : /cream cracker/.test(name) ? ['cream cracker','cream crackers'] : /amanteigad/.test(name) ? ['amanteigado','butter cookies'] : /polvilho/.test(name) ? ['de polvilho','biscoito de polvilho'] : /maisena/.test(name) ? ['maisena','cornstarch cookies'] : /maria/.test(name) ? ['Maria','Marie biscuits'] : /agua e sal/.test(name) ? ['água e sal','saltine crackers'] : /salgad/.test(name) ? ['salgado','savory crackers'] : ['doce simples','sweet biscuits'];
      label = `biscoito ${subtype[0]}`; base = subtype[1];
    }
    if (['bolo','iogurte','suco','vitamina','refrigerante'].includes(word) || head === 'suco natural') {
      const flavors = ['morango','banana','maca','laranja','uva','mamao','manga','abacaxi','maracuja','limao','coco','chocolate','cenoura'];
      const flavor = flavors.find(f => new RegExp(`\\b${f}\\b`).test(name));
      const englishFlavor = flavor === 'chocolate' ? 'chocolate' : flavor === 'cenoura' ? 'carrot' : translations[flavor] ?? '';
      label = flavor ? `${head} de ${flavor}` : `${head} sem sabor especificado`;
      base = `${englishFlavor} ${translations[word] ?? translations[head] ?? head}`;
      if (word === 'suco' || word === 'vitamina' || word === 'refrigerante' || head === 'suco natural') {
        if (state !== 'po') { state = 'bebida'; englishState = ''; }
      }
    }
    if (!base) base = head;
    const namedRecipe = head.split(' ').length > 2 && !['batata','feijao','queijo','leite','pao','bebida'].includes(word);
    query = namedRecipe ? `${head} food` : `${base} ${englishState}`;
  }
  const key = `${normalize(label)}|${state}`;
  const id = `visual-${createHash('sha256').update(key).digest('hex').slice(0,16)}`;
  return {id,label:`${label} · ${state.replaceAll('-',' ')}`,query:query.trim(),state,kind:category ? 'category' : 'food'};
}

export function buildVisualGroups(records) {
  const map = new Map();
  const seen = new Set();
  for (const row of records) {
    if (!/^BRC\d+[A-Z]$/.test(row.foodCode) || seen.has(row.foodCode)) throw new Error('Código TBCA ausente ou duplicado.');
    seen.add(row.foodCode);
    const group = describe(row);
    if (!map.has(group.id)) map.set(group.id,{...group,foods:[]});
    map.get(group.id).foods.push({code:row.foodCode,name:row.name});
  }
  return [...map.values()].sort((a,b)=>b.foods.length-a.foods.length || a.label.localeCompare(b.label,'pt-BR'));
}
