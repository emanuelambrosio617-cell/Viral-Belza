import type {
  BusinessSettings,
  Category,
  Employee,
  FinancialSettings,
  GalleryImage,
  Service,
  Testimonial,
} from '../types';

export const ASSET_IMAGES = {
  heroInterior: '/src/assets/images/hero_salon_interior_1797127874041.jpg',
  aboutLounge: '/src/assets/images/about_salon_lounge_1797127875131.jpg',
  hairAtelier: '/src/assets/images/service_hair_atelier_1797127874985.jpg',
  nailsManicure: '/src/assets/images/service_nails_manicure_1797127875406.jpg',
  makeupAesthetics: '/src/assets/images/service_makeup_aesthetics_1797127875476.jpg',
  directorPortrait: '/src/assets/images/team_director_portrait_1797127876258.jpg',
};

/**
 * Conteúdo provisório claramente identificável até o Super Admin personalizar
 * e guardar as informações oficiais no painel administrativo.
 */
export const DEFAULT_BUSINESS_SETTINGS: BusinessSettings = {
  brandName: 'Salão Virar de Beleza',
  tagline: 'Beleza contemporânea, rigor técnico e serenidade em cada atendimento.',
  description:
    'Espaço dedicado ao cuidado capilar, estética avançada, manicure e maquilhagem com atendimento personalizado e produtos selecionados. [Texto provisório editável no painel administrativo]',
  logoUrl: '',
  address: 'Avenida da Liberdade, 142 (Morada provisória — atualizar nas Configurações)',
  city: 'Lisboa',
  latitude: 38.7204,
  longitude: -9.1462,
  phone: '+351 910 000 000',
  whatsapp: '351910000000',
  email: 'contacto@salaovirardebeleza.pt',
  instagramUrl: 'https://instagram.com',
  facebookUrl: 'https://facebook.com',
  tiktokUrl: '',
  openingHours: 'Terça a Sábado: 09:30 – 19:30 · Encerrado ao Domingo e Segunda-feira',
  currency: 'EUR',
  bookingNotice:
    'Chegue com 10 minutos de antecedência. Alterações ou cancelamentos devem ser efetuados respeitando a antecedência mínima configurada.',
  cancellationHoursRule: 24,
  aboutStory:
    'O Salão Virar de Beleza nasceu com a missão de transformar cada visita num momento de pausa, confiança e cuidado genuíno. [História provisória — editável pelo Super Admin]',
  aboutMission:
    'Oferecer serviços de beleza e bem-estar com excelência técnica, higiene rigorosa e escuta ativa das necessidades de cada cliente.',
  aboutVision:
    'Ser uma referência de elegância contemporânea, sustentabilidade nos rituais capilares e atendimento humanizado.',
  aboutValues:
    'Rigor profissional · Transparência · Acolhimento sereno · Respeito pela saúde do cabelo e da pele.',
  aboutPhilosophy:
    'Acreditamos numa beleza natural e duradoura, construída com diagnósticos honestos e fórmulas suaves.',
  aboutDifferentials:
    'Diagnóstico capilar individualizado · Produtos botânicos de alta performance · Ambiente reservado e luminoso · Agendamento pontual sem esperas.',
};

export const DEFAULT_FINANCIAL_SETTINGS: FinancialSettings = {
  iban: 'PT50 0000 0000 0000 0000 0000 0 (Configurar IBAN oficial)',
  bankName: 'Banco a configurar',
  accountHolder: 'Salão Virar de Beleza',
  swiftBic: '',
  taxId: '',
};

export const INITIAL_CATEGORIES: Category[] = [
  {
    id: 'cat_cabeleireiro',
    name: 'Cabeleireiro',
    slug: 'cabeleireiro',
    description: 'Corte, styling, coloração dimensional e brushing de acabamento natural.',
    sortOrder: 1,
    active: true,
  },
  {
    id: 'cat_tratamentos',
    name: 'Tratamentos Capilares',
    slug: 'tratamentos-capilares',
    description: 'Rituais de reconstrução, hidratação profunda e saúde do couro cabeludo.',
    sortOrder: 2,
    active: true,
  },
  {
    id: 'cat_manicure',
    name: 'Unhas e Manicure',
    slug: 'unhas-e-manicure',
    description: 'Manicure clássica, verniz gel e cuidados nutritivos de cutículas.',
    sortOrder: 3,
    active: true,
  },
  {
    id: 'cat_pedicure',
    name: 'Pedicure',
    slug: 'pedicure',
    description: 'Pedicure spa completa, esfoliação suave e hidratação prolongada.',
    sortOrder: 4,
    active: true,
  },
  {
    id: 'cat_maquilhagem',
    name: 'Maquilhagem',
    slug: 'maquilhagem',
    description: 'Maquilhagem social, editorial e de noiva com acabamento luminoso.',
    sortOrder: 5,
    active: true,
  },
  {
    id: 'cat_estetica',
    name: 'Estética e Cuidados Pessoais',
    slug: 'estetica-e-cuidados',
    description: 'Limpeza de pele, design de sobrancelhas e rituais faciais.',
    sortOrder: 6,
    active: true,
  },
];

export const INITIAL_SERVICES: Service[] = [
  {
    id: 'srv_corte_assinatura',
    name: 'Corte Assinatura & Brushing',
    description: 'Diagnóstico de visagismo, lavagem relaxante com massagem capilar, corte personalizado e finalização.',
    categoryId: 'cat_cabeleireiro',
    categoryName: 'Cabeleireiro',
    price: 45,
    durationMinutes: 60,
    photoUrl: ASSET_IMAGES.hairAtelier,
    available: true,
    popular: true,
  },
  {
    id: 'srv_balayage_seda',
    name: 'Coloração Luminosa & Balayage',
    description: 'Técnica de iluminação suave adaptada ao tom de pele com proteção da fibra capilar.',
    categoryId: 'cat_cabeleireiro',
    categoryName: 'Cabeleireiro',
    price: 115,
    durationMinutes: 150,
    photoUrl: ASSET_IMAGES.hairAtelier,
    available: true,
    popular: true,
  },
  {
    id: 'srv_ritual_botanico',
    name: 'Ritual Capilar Botânico Profundo',
    description: 'Infusão intensiva de aminoácidos e óleos vegetais com vapor termal para brilho e elasticidade.',
    categoryId: 'cat_tratamentos',
    categoryName: 'Tratamentos Capilares',
    price: 55,
    durationMinutes: 60,
    photoUrl: ASSET_IMAGES.aboutLounge,
    available: true,
    popular: false,
  },
  {
    id: 'srv_manicure_gel',
    name: 'Manicure Minimalista Verniz Gel',
    description: 'Limagem de precisão, tratamento de cutículas a seco, base fortalecedora e aplicação impecável.',
    categoryId: 'cat_manicure',
    categoryName: 'Unhas e Manicure',
    price: 28,
    durationMinutes: 45,
    photoUrl: ASSET_IMAGES.nailsManicure,
    available: true,
    popular: true,
  },
  {
    id: 'srv_pedicure_spa',
    name: 'Pedicure Spa Restauradora',
    description: 'Banho aromático, cuidado podológico estético, esfoliação mineral e massagem relaxante.',
    categoryId: 'cat_pedicure',
    categoryName: 'Pedicure',
    price: 36,
    durationMinutes: 60,
    photoUrl: ASSET_IMAGES.aboutLounge,
    available: true,
    popular: false,
  },
  {
    id: 'srv_maquilhagem_evento',
    name: 'Maquilhagem Luminosa de Evento',
    description: 'Preparação de pele hidratante e maquilhagem de longa duração pensada para fotografia e luz natural.',
    categoryId: 'cat_maquilhagem',
    categoryName: 'Maquilhagem',
    price: 65,
    durationMinutes: 60,
    photoUrl: ASSET_IMAGES.makeupAesthetics,
    available: true,
    popular: true,
  },
  {
    id: 'srv_ritual_facial',
    name: 'Tratamento Facial Revitalizante',
    description: 'Limpeza profunda suave, drenagem linfática facial e máscara calmante adaptada ao tipo de pele.',
    categoryId: 'cat_estetica',
    categoryName: 'Estética e Cuidados Pessoais',
    price: 70,
    durationMinutes: 75,
    photoUrl: ASSET_IMAGES.makeupAesthetics,
    available: true,
    popular: false,
  },
];

export const INITIAL_EMPLOYEES: Employee[] = [
  {
    id: 'emp_ines_carvalho',
    userUid: '',
    fullName: 'Inês Carvalho (Exemplo)',
    specialty: 'Direção Criativa & Coloração',
    bio: 'Especialista em corte de precisão e coloração natural luminosa com mais de 10 anos de experiência em atelier.',
    photoUrl: ASSET_IMAGES.directorPortrait,
    serviceIds: ['srv_corte_assinatura', 'srv_balayage_seda', 'srv_ritual_botanico'],
    available: true,
    status: 'active',
    startHour: '09:30',
    endHour: '19:30',
    workingDays: [2, 3, 4, 5, 6],
  },
  {
    id: 'emp_sofia_mendes',
    userUid: '',
    fullName: 'Sofia Mendes (Exemplo)',
    specialty: 'Manicure, Pedicure & Nail Care',
    bio: 'Dedicada à saúde da unha natural, acabamentos minimalistas e rituais de spa para mãos e pés.',
    photoUrl: ASSET_IMAGES.nailsManicure,
    serviceIds: ['srv_manicure_gel', 'srv_pedicure_spa'],
    available: true,
    status: 'active',
    startHour: '09:30',
    endHour: '19:30',
    workingDays: [2, 3, 4, 5, 6],
  },
  {
    id: 'emp_clara_ribeiro',
    userUid: '',
    fullName: 'Clara Ribeiro (Exemplo)',
    specialty: 'Maquilhagem & Estética Facial',
    bio: 'Maquilhadora e esteticista focada em pele radiante, sobrancelhas naturais e preparação de noivas.',
    photoUrl: ASSET_IMAGES.makeupAesthetics,
    serviceIds: ['srv_maquilhagem_evento', 'srv_ritual_facial'],
    available: true,
    status: 'active',
    startHour: '10:00',
    endHour: '19:00',
    workingDays: [2, 3, 4, 5, 6],
  },
];

export const INITIAL_GALLERY: GalleryImage[] = [
  {
    id: 'gal_01',
    title: 'Ondas Naturais & Brilho Seda',
    category: 'Cabeleireiro',
    imageUrl: ASSET_IMAGES.hairAtelier,
    description: 'Corte em camadas leves com finalização luminosa.',
    featured: true,
    published: true,
  },
  {
    id: 'gal_02',
    title: 'Manicure Rosa Pó Minimalista',
    category: 'Unhas e Manicure',
    imageUrl: ASSET_IMAGES.nailsManicure,
    description: 'Acabamento translúcido natural com hidratação botânica.',
    featured: true,
    published: true,
  },
  {
    id: 'gal_03',
    title: 'Pele Radiante & Maquilhagem Editorial',
    category: 'Maquilhagem',
    imageUrl: ASSET_IMAGES.makeupAesthetics,
    description: 'Maquilhagem luminosa com foco na textura natural da pele.',
    featured: true,
    published: true,
  },
  {
    id: 'gal_04',
    title: 'O Nosso Espaço Principal',
    category: 'Espaço',
    imageUrl: ASSET_IMAGES.heroInterior,
    description: 'Luz natural, mármore travertino e conforto sereno em cada estação.',
    featured: true,
    published: true,
  },
  {
    id: 'gal_05',
    title: 'Suite de Manicure & Bem-Estar',
    category: 'Espaço',
    imageUrl: ASSET_IMAGES.aboutLounge,
    description: 'Zona reservada para cuidados de mãos e rituais relaxantes.',
    featured: false,
    published: true,
  },
];

export const INITIAL_TESTIMONIALS: Testimonial[] = [
  {
    id: 'test_01',
    clientName: 'Mariana Costa (Exemplo)',
    serviceTaken: 'Corte Assinatura & Brushing',
    quote:
      'Desde a primeira consulta senti uma atenção rara ao detalhe. O corte manteve a forma perfeita durante meses e o ambiente transmite uma calma imediata.',
    rating: 5,
    featured: true,
    published: true,
  },
  {
    id: 'test_02',
    clientName: 'Beatriz Almeida (Exemplo)',
    serviceTaken: 'Manicure Minimalista Verniz Gel',
    quote:
      'Higiene irrepreensível, tons nude elegantes e zero pressa durante o atendimento. Tornou-se o meu momento mensal de pausa.',
    rating: 5,
    featured: true,
    published: true,
  },
  {
    id: 'test_03',
    clientName: 'Helena Tavares (Exemplo)',
    serviceTaken: 'Maquilhagem Luminosa de Evento',
    quote:
      'A maquilhagem manteve-se intacta durante todo o casamento com um aspeto leve e natural nas fotografias.',
    rating: 5,
    featured: true,
    published: true,
  },
];
