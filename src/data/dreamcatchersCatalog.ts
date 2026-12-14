import dc01Img from '../assets/images/DC-01.webp';
import dc02Img from '../assets/images/DC-02.webp';
import dc03Img from '../assets/images/DC-03.webp';
import dc04Img from '../assets/images/DC-04.webp';
import dc05Img from '../assets/images/DC-05.webp';
import dc06Img from '../assets/images/DC-06.webp';
import dc07Img from '../assets/images/DC-07.webp';
import dc08Img from '../assets/images/DC-08.webp';
import dc09Img from '../assets/images/DC-09.webp';
import dc10Img from '../assets/images/DC-10.webp';
import dc11Img from '../assets/images/DC-11.webp';
import dc12Img from '../assets/images/DC-12.webp';
import dc13Img from '../assets/images/DC-13.webp';
import dc14Img from '../assets/images/DC-14.webp';
import dc15Img from '../assets/images/DC-15.webp';
import dc16Img from '../assets/images/DC-16.webp';
import dc17Img from '../assets/images/DC-17.webp';
import dc18Img from '../assets/images/DC-18.webp';
import dc19Img from '../assets/images/DC-19.webp';
import dc20Img from '../assets/images/DC-20.webp';
import dc21Img from '../assets/images/DC-21.webp';
import dc22Img from '../assets/images/DC-22.webp';
import dc23Img from '../assets/images/DC-23.webp';
import dc24Img from '../assets/images/DC-24.webp';
import dc25Img from '../assets/images/DC-25.webp';
import dc26Img from '../assets/images/DC-26.webp';
import dc27Img from '../assets/images/DC-27.webp';
import dc28Img from '../assets/images/DC-28.webp';
import dc29Img from '../assets/images/DC-29.webp';
import dc30Img from '../assets/images/DC-30.webp';
import dc31Img from '../assets/images/DC-31.webp';
import dc32Img from '../assets/images/DC-32.webp';
import dc33Img from '../assets/images/DC-33.webp';
import dc34Img from '../assets/images/DC-34.webp';
import { CATALOG_RAW_PRODUCTS } from './catalogRaw';
import { getProductSlug } from '../utils/productSlug';
import type { Product } from '../types';

const DC_IMAGE_MAP: Record<string, string> = {
  'src/assets/images/DC-01.webp': dc01Img,
  'src/assets/images/DC-02.webp': dc02Img,
  'src/assets/images/DC-03.webp': dc03Img,
  'src/assets/images/DC-04.webp': dc04Img,
  'src/assets/images/DC-05.webp': dc05Img,
  'src/assets/images/DC-06.webp': dc06Img,
  'src/assets/images/DC-07.webp': dc07Img,
  'src/assets/images/DC-08.webp': dc08Img,
  'src/assets/images/DC-09.webp': dc09Img,
  'src/assets/images/DC-10.webp': dc10Img,
  'src/assets/images/DC-11.webp': dc11Img,
  'src/assets/images/DC-12.webp': dc12Img,
  'src/assets/images/DC-13.webp': dc13Img,
  'src/assets/images/DC-14.webp': dc14Img,
  'src/assets/images/DC-15.webp': dc15Img,
  'src/assets/images/DC-16.webp': dc16Img,
  'src/assets/images/DC-17.webp': dc17Img,
  'src/assets/images/DC-18.webp': dc18Img,
  'src/assets/images/DC-19.webp': dc19Img,
  'src/assets/images/DC-20.webp': dc20Img,
  'src/assets/images/DC-21.webp': dc21Img,
  'src/assets/images/DC-22.webp': dc22Img,
  'src/assets/images/DC-23.webp': dc23Img,
  'src/assets/images/DC-24.webp': dc24Img,
  'src/assets/images/DC-25.webp': dc25Img,
  'src/assets/images/DC-26.webp': dc26Img,
  'src/assets/images/DC-27.webp': dc27Img,
  'src/assets/images/DC-28.webp': dc28Img,
  'src/assets/images/DC-29.webp': dc29Img,
  'src/assets/images/DC-30.webp': dc30Img,
  'src/assets/images/DC-31.webp': dc31Img,
  'src/assets/images/DC-32.webp': dc32Img,
  'src/assets/images/DC-33.webp': dc33Img,
  'src/assets/images/DC-34.webp': dc34Img,
};

export const DREAMCATCHER_PRODUCTS: Product[] = CATALOG_RAW_PRODUCTS.filter(
  (item) => item.id.startsWith('DC-'),
).map(({ imageAsset, ...rest }) => ({
  ...rest,
  title: rest.title || rest.name,
  dimensions: rest.dimensions || rest.size,
  colorTags: rest.colorTags || rest.colourTags || [],
  priceAUD:
    typeof rest.priceAUD === 'number'
      ? rest.priceAUD
      : Number(rest.price) || 47,
  stockCount: rest.stockCount ?? (rest.inStock === false ? 0 : 1),
  slug: getProductSlug(rest),
  imageUrl: DC_IMAGE_MAP[imageAsset] || '',
}));
