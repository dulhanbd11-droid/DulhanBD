import heroDulhanWinterImg from '../assets/images/hero_dulhan_winter_1794888547702.jpg';
import catWinterCollectionImg from '../assets/images/cat_winter_collection_1794888547548.jpg';
import subKashmiriSweaterImg from '../assets/images/sub_kashmiri_sweater_1794888548071.jpg';
import subHoodieCollectionImg from '../assets/images/sub_hoodie_collection_1794888547875.jpg';
import subPonchoCollectionImg from '../assets/images/sub_poncho_collection_1794888548453.jpg';
import catBagsEditorialImg from '../assets/images/cat_bags_editorial_1794888549332.jpg';
import catFashionAccessoriesImg from '../assets/images/cat_fashion_accessories_1794888550212.jpg';
import catJewelryCollectionImg from '../assets/images/cat_jewelry_collection_1794888549564.jpg';
import catWomensFashionImg from '../assets/images/cat_womens_fashion_1794888550450.jpg';

export interface StoreSubCategory {
  name: string;
  slug: string;
  image?: string;
}

export interface StoreCategory {
  id: string;
  name: string;
  slug: string;
  image: string;
  bannerImage?: string;
  subtitle?: string;
  order: number;
  isPrimary?: boolean;
  isUpcoming?: boolean;
  subCategories?: StoreSubCategory[];
  styles?: string[];
}

export const WINTER_SUB_CATEGORIES: StoreSubCategory[] = [
  {
    name: 'Kashmiri Sweater',
    slug: 'kashmiri-sweater',
    image: subKashmiriSweaterImg,
  },
  {
    name: 'Hoodie Collection',
    slug: 'hoodie-collection',
    image: subHoodieCollectionImg,
  },
  {
    name: 'Poncho Collection',
    slug: 'poncho-collection',
    image: subPonchoCollectionImg,
  },
];

export const DEFAULT_CATEGORIES: StoreCategory[] = [
  {
    id: 'winter-collection',
    name: 'Winter Collection',
    slug: 'winter-collection',
    image: catWinterCollectionImg,
    bannerImage: heroDulhanWinterImg,
    subtitle: 'Kashmiri Sweater, Hoodie Collection & Poncho Collection',
    order: 1,
    isPrimary: true,
    isUpcoming: false,
    subCategories: WINTER_SUB_CATEGORIES,
    styles: ['Kashmiri Sweater', 'Hoodie Collection', 'Poncho Collection'],
  },
  {
    id: 'bags',
    name: 'Bags',
    slug: 'bags',
    image: catBagsEditorialImg,
    bannerImage: catBagsEditorialImg,
    subtitle: 'Handbags, Shoulder Bags, Backpacks & Crossbody Bags',
    order: 2,
    isUpcoming: true,
    subCategories: [
      { name: 'Handbags', slug: 'handbags', image: catBagsEditorialImg },
      { name: 'Shoulder Bags', slug: 'shoulder-bags', image: catBagsEditorialImg },
      { name: 'Backpacks', slug: 'backpacks', image: catBagsEditorialImg },
      { name: 'Crossbody Bags', slug: 'crossbody-bags', image: catBagsEditorialImg },
    ],
    styles: ['Handbags', 'Shoulder Bags', 'Backpacks', 'Crossbody Bags'],
  },
  {
    id: 'fashion-accessories',
    name: 'Fashion Accessories',
    slug: 'fashion-accessories',
    image: catFashionAccessoriesImg,
    bannerImage: catFashionAccessoriesImg,
    subtitle: 'Watches, Wallets, Sunglasses & Other Accessories',
    order: 3,
    isUpcoming: true,
    subCategories: [
      { name: 'Watches', slug: 'watches', image: catFashionAccessoriesImg },
      { name: 'Wallets', slug: 'wallets', image: catFashionAccessoriesImg },
      { name: 'Sunglasses', slug: 'sunglasses', image: catFashionAccessoriesImg },
      { name: 'Other Accessories', slug: 'other-accessories', image: catFashionAccessoriesImg },
    ],
    styles: ['Watches', 'Wallets', 'Sunglasses', 'Other Accessories'],
  },
  {
    id: 'jewelry-collection',
    name: 'Jewelry Collection',
    slug: 'jewelry-collection',
    image: catJewelryCollectionImg,
    bannerImage: catJewelryCollectionImg,
    subtitle: 'Earrings, Necklaces, Bracelets & Rings',
    order: 4,
    isUpcoming: true,
    subCategories: [
      { name: 'Earrings', slug: 'earrings', image: catJewelryCollectionImg },
      { name: 'Necklaces', slug: 'necklaces', image: catJewelryCollectionImg },
      { name: 'Bracelets', slug: 'bracelets', image: catJewelryCollectionImg },
      { name: 'Rings', slug: 'rings', image: catJewelryCollectionImg },
    ],
    styles: ['Earrings', 'Necklaces', 'Bracelets', 'Rings'],
  },
  {
    id: 'womens-fashion',
    name: "Women's Fashion",
    slug: 'womens-fashion',
    image: catWomensFashionImg,
    bannerImage: catWomensFashionImg,
    subtitle: "Women's Clothing, Tops & Tunics, Other Fashion Items",
    order: 5,
    isUpcoming: true,
    subCategories: [
      { name: "Women's Clothing", slug: 'womens-clothing', image: catWomensFashionImg },
      { name: 'Tops & Tunics', slug: 'tops-and-tunics', image: catWomensFashionImg },
      { name: 'Other Fashion Items', slug: 'other-fashion-items', image: catWomensFashionImg },
    ],
    styles: ["Women's Clothing", 'Tops & Tunics', 'Other Fashion Items'],
  },
];

export const MAIN_NAV_MENU = [
  { label: 'Home', to: '/', matchPath: '/' },
  { label: 'All Products', to: '/shop', matchPath: '/shop' },
  {
    label: 'Winter Collection',
    to: '/shop?category=winter-collection',
    categorySlug: 'winter-collection',
    subItems: WINTER_SUB_CATEGORIES,
  },
  {
    label: 'Bags',
    to: '/shop?category=bags',
    categorySlug: 'bags',
    subItems: [
      { name: 'Handbags', slug: 'handbags' },
      { name: 'Shoulder Bags', slug: 'shoulder-bags' },
      { name: 'Backpacks', slug: 'backpacks' },
      { name: 'Crossbody Bags', slug: 'crossbody-bags' },
    ],
  },
  {
    label: 'Fashion Accessories',
    to: '/shop?category=fashion-accessories',
    categorySlug: 'fashion-accessories',
    subItems: [
      { name: 'Watches', slug: 'watches' },
      { name: 'Wallets', slug: 'wallets' },
      { name: 'Sunglasses', slug: 'sunglasses' },
      { name: 'Other Accessories', slug: 'other-accessories' },
    ],
  },
  {
    label: 'Jewelry',
    to: '/shop?category=jewelry-collection',
    categorySlug: 'jewelry-collection',
    subItems: [
      { name: 'Earrings', slug: 'earrings' },
      { name: 'Necklaces', slug: 'necklaces' },
      { name: 'Bracelets', slug: 'bracelets' },
      { name: 'Rings', slug: 'rings' },
    ],
  },
  { label: 'New Arrivals', to: '/shop?filter=new', filterKey: 'new' },
  { label: 'Special Offers', to: '/shop?filter=offer', filterKey: 'offer' },
];

export const DEFAULT_HERO_SLIDES = [
  {
    image: heroDulhanWinterImg,
    link: '/shop?category=winter-collection',
  },
  {
    image: catWinterCollectionImg,
    link: '/shop?filter=new',
  },
  {
    image: catBagsEditorialImg,
    link: '/shop?category=bags',
  },
];

export const DEFAULT_SIGNATURE_BANNER = {
  image: catWinterCollectionImg,
  badge: 'শীতকালীন বিশেষ কালেকশন',
  title: 'Kashmiri Sweater, Hoodie ও Poncho কালেকশন',
  description:
    'আধুনিক ও মার্জিত ফ্যাশন ব্র্যান্ড Dulhan BD-তে পাচ্ছেন আরামদায়ক কাশ্মীরি সোয়েটার, হেভিওয়েট হুডি এবং স্টাইলিশ পঞ্চো কালেকশন—সাথে সারা দেশে দ্রুত ক্যাশ অন ডেলিভারি।',
  primaryCtaText: 'Winter Collection দেখুন',
  primaryCtaLink: '/shop?category=winter-collection',
  secondaryCtaText: 'Special Offers দেখুন',
  secondaryCtaLink: '/shop?filter=offer',
};

export const DEFAULT_PROMO_CARDS = [
  {
    image: subKashmiriSweaterImg,
    link: '/shop?category=kashmiri-sweater',
    title: 'Kashmiri Sweater',
  },
  {
    image: subPonchoCollectionImg,
    link: '/shop?category=poncho-collection',
    title: 'Poncho Collection',
  },
];

export const DEFAULT_TESTIMONIALS = [
  {
    id: 'default-t1',
    name: 'তানজিলা রহমান',
    location: 'ধানমন্ডি, ঢাকা',
    text: 'Dulhan BD থেকে একটা ব্লাশ পিঙ্ক কাশ্মীরি সোয়েটার আর হুডি নিয়েছিলাম। ফেব্রিকের মান, রঙ আর ফিনিশিং আসলেই অসাধারণ।',
    rating: 5,
  },
  {
    id: 'default-t2',
    name: 'মেহজাবিন চৌধুরী',
    location: 'চট্টগ্রাম',
    text: 'শীতের জন্য পঞ্চো কালেকশন থেকে একটা বেইজ পঞ্চো অর্ডার করেছিলাম। ২ দিনের মধ্যেই হাতে পেয়েছি, লুকটা ভীষণ এলিগ্যান্ট।',
    rating: 5,
  },
  {
    id: 'default-t3',
    name: 'নুসরাত জাহান',
    location: 'উত্তরা, ঢাকা',
    text: 'প্যাকেজিং আর কাস্টমার সাপোর্ট দুটোই খুব প্রিমিয়াম। বিকাশ পেমেন্টে ইনস্ট্যান্ট ডিসকাউন্টও পেয়েছি।',
    rating: 5,
  },
];
