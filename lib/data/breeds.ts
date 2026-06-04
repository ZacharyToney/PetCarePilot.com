// Breed suggestions per species for type-ahead. Free text is always allowed —
// these are just suggestions. Keyed by the species values used in the pet form.

const DOG = [
  'Affenpinscher', 'Afghan Hound', 'Airedale Terrier', 'Akita', 'Alaskan Klee Kai', 'Alaskan Malamute',
  'American Bulldog', 'American Bully', 'American Cocker Spaniel', 'American Eskimo Dog',
  'American Foxhound', 'American Hairless Terrier', 'American Pit Bull Terrier',
  'American Staffordshire Terrier', 'Anatolian Shepherd', 'Australian Cattle Dog', 'Australian Kelpie',
  'Australian Shepherd', 'Australian Terrier', 'Basenji', 'Basset Hound', 'Beagle', 'Bearded Collie',
  'Beauceron', 'Bedlington Terrier', 'Belgian Malinois', 'Belgian Sheepdog', 'Belgian Tervuren',
  'Bernese Mountain Dog', 'Bichon Frise', 'Black and Tan Coonhound', 'Black Russian Terrier',
  'Bloodhound', 'Blue Heeler', 'Bluetick Coonhound', 'Boerboel', 'Border Collie', 'Border Terrier',
  'Borzoi', 'Boston Terrier', 'Bouvier des Flandres', 'Boxer', 'Boykin Spaniel', 'Briard', 'Brittany',
  'Brussels Griffon', 'Bull Terrier', 'Bulldog', 'Bullmastiff', 'Cairn Terrier', 'Cane Corso',
  'Cardigan Welsh Corgi', 'Catahoula Leopard Dog', 'Cavalier King Charles Spaniel', 'Chihuahua',
  'Chinese Crested', 'Chinese Shar-Pei', 'Chow Chow', 'Clumber Spaniel', 'Cockapoo', 'Cocker Spaniel',
  'Collie', 'Coonhound', 'Corgi', 'Coton de Tulear', 'Curly-Coated Retriever', 'Dachshund', 'Dalmatian',
  'Dandie Dinmont Terrier', 'Doberman Pinscher', 'Dogo Argentino', 'Dogue de Bordeaux',
  'English Cocker Spaniel', 'English Foxhound', 'English Setter', 'English Springer Spaniel',
  'English Toy Spaniel', 'Entlebucher Mountain Dog', 'Field Spaniel', 'Finnish Lapphund',
  'Finnish Spitz', 'Flat-Coated Retriever', 'Fox Terrier', 'French Bulldog', 'German Pinscher',
  'German Shepherd', 'German Shorthaired Pointer', 'German Wirehaired Pointer', 'Giant Schnauzer',
  'Glen of Imaal Terrier', 'Golden Retriever', 'Goldendoodle', 'Gordon Setter', 'Great Dane',
  'Great Pyrenees', 'Greater Swiss Mountain Dog', 'Greyhound', 'Havanese', 'Ibizan Hound',
  'Icelandic Sheepdog', 'Irish Setter', 'Irish Terrier', 'Irish Water Spaniel', 'Irish Wolfhound',
  'Italian Greyhound', 'Jack Russell Terrier', 'Japanese Chin', 'Japanese Spitz', 'Keeshond',
  'Kerry Blue Terrier', 'Komondor', 'Kuvasz', 'Labradoodle', 'Labrador Retriever', 'Lagotto Romagnolo',
  'Lakeland Terrier', 'Leonberger', 'Lhasa Apso', 'Lowchen', 'Maltese', 'Maltipoo', 'Manchester Terrier',
  'Mastiff', 'Miniature American Shepherd', 'Miniature Pinscher', 'Miniature Schnauzer', 'Mixed Breed',
  'Mudi', 'Neapolitan Mastiff', 'Newfoundland', 'Norfolk Terrier', 'Norwegian Elkhound',
  'Norwich Terrier', 'Nova Scotia Duck Tolling Retriever', 'Old English Sheepdog', 'Papillon',
  'Parson Russell Terrier', 'Pekingese', 'Pembroke Welsh Corgi', 'Petit Basset Griffon Vendeen',
  'Pharaoh Hound', 'Plott Hound', 'Pointer', 'Polish Lowland Sheepdog', 'Pomeranian', 'Pomsky',
  'Poodle', 'Portuguese Water Dog', 'Pug', 'Puggle', 'Puli', 'Rat Terrier', 'Redbone Coonhound',
  'Rhodesian Ridgeback', 'Rottweiler', 'Saint Bernard', 'Saluki', 'Samoyed', 'Schipperke',
  'Scottish Deerhound', 'Scottish Terrier', 'Sealyham Terrier', 'Shetland Sheepdog', 'Shiba Inu',
  'Shih Tzu', 'Siberian Husky', 'Silky Terrier', 'Skye Terrier', 'Sloughi', 'Soft Coated Wheaten Terrier',
  'Spinone Italiano', 'Staffordshire Bull Terrier', 'Standard Schnauzer', 'Sussex Spaniel',
  'Swedish Vallhund', 'Tibetan Mastiff', 'Tibetan Spaniel', 'Tibetan Terrier', 'Toy Fox Terrier',
  'Treeing Walker Coonhound', 'Vizsla', 'Weimaraner', 'Welsh Springer Spaniel', 'Welsh Terrier',
  'West Highland White Terrier', 'Whippet', 'Wire Fox Terrier', 'Wirehaired Pointing Griffon',
  'Xoloitzcuintli', 'Yorkshire Terrier',
]

const CAT = [
  'Abyssinian', 'American Bobtail', 'American Curl', 'American Shorthair', 'American Wirehair',
  'Balinese', 'Bengal', 'Birman', 'Bombay', 'British Longhair', 'British Shorthair', 'Burmese',
  'Burmilla', 'Chartreux', 'Cornish Rex', 'Devon Rex', 'Domestic Longhair', 'Domestic Medium Hair',
  'Domestic Shorthair', 'Egyptian Mau', 'Exotic Shorthair', 'Havana Brown', 'Himalayan', 'Japanese Bobtail',
  'Korat', 'LaPerm', 'Maine Coon', 'Manx', 'Munchkin', 'Nebelung', 'Norwegian Forest Cat', 'Ocicat',
  'Oriental Shorthair', 'Persian', 'Peterbald', 'Ragamuffin', 'Ragdoll', 'Russian Blue', 'Savannah',
  'Scottish Fold', 'Selkirk Rex', 'Siamese', 'Siberian', 'Singapura', 'Snowshoe', 'Somali', 'Sphynx',
  'Tonkinese', 'Turkish Angora', 'Turkish Van',
]

const BIRD = [
  'African Grey Parrot', 'Amazon Parrot', 'Budgerigar (Budgie)', 'Caique', 'Canary', 'Cockatiel',
  'Cockatoo', 'Conure', 'Dove', 'Eclectus Parrot', 'Finch', 'Galah', 'Lorikeet', 'Lovebird', 'Macaw',
  'Parakeet', 'Parrotlet', 'Pigeon', 'Pionus Parrot', 'Quaker Parrot', 'Senegal Parrot', 'Toucan',
]

const RABBIT = [
  'American', 'American Fuzzy Lop', 'Angora', 'Belgian Hare', 'Britannia Petite', 'Californian',
  'Checkered Giant', 'Chinchilla', 'Dutch', 'Dwarf Hotot', 'English Lop', 'English Spot', 'Flemish Giant',
  'Florida White', 'Harlequin', 'Havana', 'Holland Lop', 'Jersey Wooly', 'Lionhead', 'Mini Lop',
  'Mini Rex', 'Netherland Dwarf', 'New Zealand', 'Polish', 'Rex', 'Satin', 'Silver Fox', 'Mixed Breed',
]

const REPTILE = [
  'Ball Python', 'Bearded Dragon', 'Blue-Tongued Skink', 'Boa Constrictor', 'Box Turtle', 'Chameleon',
  'Corn Snake', 'Crested Gecko', 'Day Gecko', 'Gargoyle Gecko', 'Gecko', 'Green Anole', 'Green Iguana',
  'Hognose Snake', 'Kingsnake', 'Leopard Gecko', 'Milk Snake', 'Monitor Lizard', 'Red-Eared Slider',
  'Russian Tortoise', 'Sulcata Tortoise', 'Tegu', 'Tortoise', 'Uromastyx', 'Veiled Chameleon',
  'Water Dragon',
]

export const BREEDS: Record<string, string[]> = {
  dog: DOG,
  cat: CAT,
  bird: BIRD,
  rabbit: RABBIT,
  reptile: REPTILE,
  other: [],
}
