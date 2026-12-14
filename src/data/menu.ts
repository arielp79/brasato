export interface PizzaItem {
  id: number;
  name: string;
  ingredients: string;
  price: number;
  featuredInScroll?: boolean;
  image?: string;
}

export const BRASATO_INFO = {
  brandName: "Brasato",
  handle: "@brasato.cipo",
  city: "Cipolletti",
  phone: "2995078916",
  whatsappNumber: "5492995078916",
  baseDescription: "Bases con Masa Madre, maduración en frío de 48 hs, pomarola y mozzarella — horneadas a leña y terminadas a 450°.",
  highlights: [
    "Fabricamos nuestra propia Masa Madre (levadura 100% natural).",
    "Maduración en frío de 48 hs; horneadas a leña y terminadas a 450°.",
    "La jornada laboral comienza 8 hs antes del despacho.",
    "Emprendimiento de Cipolletti con proveedores de la zona y de toda Argentina.",
    "Equipo de 8 integrantes con labores específicas.",
  ],
  sourdoughBenefits: [
    "Alto nivel de antioxidantes",
    "Bajo índice glucémico",
    "Mejora la digestión",
    "Menor índice de grasa",
    "Genera prebióticos en su fermentación",
    "Contiene ácido láctico",
    "Mejora su calidad proteica",
    "Mayor conservación natural",
  ],
};

export const PIZZAS_MENU: PizzaItem[] = [
  { id: 1, name: "Mozzarella, Orégano y Aceitunas Verdes", ingredients: "Pomarola, mozzarella, orégano y aceitunas verdes.", price: 25000 },
  { id: 2, name: "Jamón Cocido, Morrones y Aceitunas", ingredients: "Pomarola, mozzarella, jamón cocido, morrones y aceitunas verdes.", price: 27000 },
  { id: 3, name: "Panceta Ahumada, Roquefort y Nueces", ingredients: "Pomarola, mozzarella, panceta ahumada, roquefort y nueces.", price: 28000 },
  { id: 4, name: "Tomates Naturales, Albahaca, Oliva y Ajo", ingredients: "Pomarola, mozzarella, tomates naturales, albahaca, aceite de oliva y ajo.", price: 27000 },
  { id: 5, name: "Roquefort y Almendras", ingredients: "Pomarola, mozzarella, roquefort y almendras.", price: 27000 },
  { id: 6, name: "Panceta Ahumada, Tomates Secos y Castañas", ingredients: "Pomarola, mozzarella, panceta ahumada, tomates secos y castañas de Cajú.", price: 28000 },
  { id: 7, name: "Camarones, Finlandia y Ciboulette", ingredients: "Pomarola, mozzarella, camarones, queso Finlandia y ciboulette.", price: 31000 },
  { id: 8, name: "Provolone, Tomates Secos y Aceitunas", ingredients: "Pomarola, mozzarella, provolone, tomates secos y aceitunas verdes.", price: 28000 },
  { id: 9, name: "Pepperoni y Merkén", ingredients: "Pomarola, mozzarella, pepperoni y merkén.", price: 29000, featuredInScroll: true },
  { id: 10, name: "Jamón Crudo, Rúcula, Tomates Secos y Aceitunas", ingredients: "Pomarola, mozzarella, jamón crudo, rúcula, tomates secos y aceitunas verdes.", price: 28000, featuredInScroll: true },
  { id: 11, name: "Champiñones, Espárragos y Aceto", ingredients: "Pomarola, mozzarella, champiñones naturales, espárragos al natural y reducción de aceto.", price: 29000 },
  { id: 12, name: "Parmesano, Provolone, Roquefort y Aceitunas", ingredients: "Pomarola, mozzarella, parmesano, provolone, roquefort y aceitunas verdes.", price: 28000 },
  { id: 13, name: "Cebollas Salteadas, Ají y Orégano", ingredients: "Pomarola, mozzarella, cebollas salteadas, toques de ají y orégano.", price: 28000, featuredInScroll: true },
  { id: 14, name: "Peras Salteadas, Roquefort, Brie y Frutos Secos", ingredients: "Pomarola, mozzarella, peras naturales salteadas, roquefort, queso brie y almendras o nueces.", price: 30000 },
  { id: 15, name: "Ananá Natural Caramelizado", ingredients: "Pomarola, mozzarella y ananá natural caramelizado.", price: 28000 },
  { id: 15.1, name: "Ananá Natural Caramelizado + Jamón Cocido", ingredients: "Pomarola, mozzarella, ananá natural caramelizado y jamón cocido opcional.", price: 29000 },
  { id: 16, name: "Cherrys Asados, Parmesano, Provolone y Albahaca", ingredients: "Pomarola, mozzarella, cherrys asados, parmesano, provolone y hojas de albahaca.", price: 29000 },
  { id: 17, name: "Salchichas Alemanas, Pepinos y Mostaza Dijon", ingredients: "Pomarola, mozzarella, salchichas alemanas, pepinos encurtidos y toques de mostaza Dijon.", price: 29000 },
  { id: 18, name: "Alcauciles y Langostinos al Pesto de Pistacho", ingredients: "Pomarola, mozzarella, alcauciles y langostinos salteados con manteca cítrica, pesto de pistacho y parmesano.", price: 34000, featuredInScroll: true },
  { id: 19, name: "Anchoas, Pomarola con Ajo, Alcaparras y Negras", ingredients: "Mozzarella, filetes de anchoas, pomarola con ajo, alcaparras y aceitunas negras.", price: 30000 },
  { id: 20, name: "Palmitos, Salsa Golf, Bocconcino y Pesto Cítrico", ingredients: "Pomarola, mozzarella, palmitos, salsa golf, bocconcino y pesto cítrico.", price: 30000 },
];
