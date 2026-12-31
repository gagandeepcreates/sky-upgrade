export interface SlideImage {
  src: string;
  alt: string;
  objectPosition?: string;
}

export const DOMAIN_IMAGES = {
  finance: [
    { src: "/images/finance.jpg", alt: "Finance wealth mindset", objectPosition: "center top" },
    { src: "/images/finance-2.jpg", alt: "Focus on capital", objectPosition: "center center" },
    { src: "/images/finance-3.jpg", alt: "Money typography", objectPosition: "center center" },
  ] as SlideImage[],

  study: [
    { src: "/images/study.jpg", alt: "Reading in the park", objectPosition: "center center" },
    { src: "/images/study-2.jpg", alt: "Library study session", objectPosition: "center top" },
    { src: "/images/study-3.jpg", alt: "Quiet reading break", objectPosition: "center center" },
    { src: "/images/study-4.jpg", alt: "Overhead book reading", objectPosition: "center center" },
  ] as SlideImage[],

  swimming: [
    { src: "/images/swimming.jpg", alt: "Lap pool swimming", objectPosition: "center center" },
    { src: "/images/swimming-2.jpg", alt: "Freestyle stroke overhead", objectPosition: "center center" },
    { src: "/images/swimming-3.jpg", alt: "Butterfly stroke splash", objectPosition: "center center" },
  ] as SlideImage[],

  badminton: [
    { src: "/images/badminton.jpg", alt: "Shuttlecock on racket", objectPosition: "center center" },
    { src: "/images/badminton-2.jpg", alt: "Babolat rackets on court", objectPosition: "center center" },
    { src: "/images/badminton-3.jpg", alt: "Yonex rackets and bag", objectPosition: "center center" },
  ] as SlideImage[],

  chess: [
    { src: "/images/chess.jpg", alt: "Monochrome chess pieces", objectPosition: "center center" },
    { src: "/images/chess-2.jpg", alt: "Chessboard and coffee", objectPosition: "center center" },
    { src: "/images/chess-3.jpg", alt: "Sunlit wooden chessboard", objectPosition: "center center" },
  ] as SlideImage[],

  sports: [
    { src: "/images/swimming-2.jpg", alt: "Swimming", objectPosition: "center center" },
    { src: "/images/badminton-2.jpg", alt: "Badminton", objectPosition: "center center" },
    { src: "/images/chess-3.jpg", alt: "Chess", objectPosition: "center center" },
    { src: "/images/football.jpg", alt: "Football", objectPosition: "center center" },
    { src: "/images/running.jpg", alt: "Running", objectPosition: "center center" },
  ] as SlideImage[],

  diet: [
    { src: "/images/diet.jpg", alt: "Eggs and avocado bowl", objectPosition: "center center" },
    { src: "/images/diet-2.jpg", alt: "Chicken broccoli meal prep", objectPosition: "center center" },
    { src: "/images/diet-3.jpg", alt: "Steak egg and fruit board", objectPosition: "center center" },
  ] as SlideImage[],

  gym: [
    { src: "/images/gym.jpg", alt: "Strength athlete", objectPosition: "center top" },
    { src: "/images/gym-2.jpg", alt: "Dumbbells and headphones", objectPosition: "center center" },
    { src: "/images/gym-3.jpg", alt: "Night gym session", objectPosition: "center center" },
    { src: "/images/pullups.jpg", alt: "Sunset pull-up bar", objectPosition: "center center" },
  ] as SlideImage[],
};
