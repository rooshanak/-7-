import heroOffsetPressTable from '@/src/assets/images/hero_offset_press_table_1797421495800.jpg';
import wonderShahnamehBook from '@/src/assets/images/wonder_shahnameh_book_1797421494214.jpg';
import wonderLuxuryPackaging from '@/src/assets/images/wonder_luxury_packaging_1797421496263.jpg';
import wonderSpotUvCatalog from '@/src/assets/images/wonder_spot_uv_catalog_1797421497713.jpg';
import wonderPantonePoster from '@/src/assets/images/wonder_pantone_poster_1797421497764.jpg';
import wingGreenStudio from '@/src/assets/images/wing_green_studio_1797427986820.jpg';
import wingBluePress from '@/src/assets/images/wing_blue_press_1797427989027.jpg';
import wingRedBindery from '@/src/assets/images/wing_red_bindery_1797427984620.jpg';
import wingYellowMarket from '@/src/assets/images/wing_yellow_market_1797428012186.jpg';
import wingWhiteMasters from '@/src/assets/images/wing_white_masters_1797427992322.jpg';
import wingPurpleGuild from '@/src/assets/images/wing_purple_guild_1797427990930.jpg';
import type { StaticImageData } from 'next/image';

export const HERO_TABLE_IMAGE: StaticImageData = heroOffsetPressTable;

export const WONDER_ARTWORK: Record<
  'shahnameh' | 'packaging' | 'catalog' | 'poster',
  StaticImageData
> = {
  shahnameh: wonderShahnamehBook,
  packaging: wonderLuxuryPackaging,
  catalog: wonderSpotUvCatalog,
  poster: wonderPantonePoster,
};

export const CAMPUS_WING_ARTWORK: Record<
  'green' | 'blue' | 'red' | 'yellow' | 'white' | 'purple',
  StaticImageData
> = {
  green: wingGreenStudio,
  blue: wingBluePress,
  red: wingRedBindery,
  yellow: wingYellowMarket,
  white: wingWhiteMasters,
  purple: wingPurpleGuild,
};
