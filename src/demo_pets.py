"""The app's example animals: INVENTED profiles with public-domain (CC0) photos. Writes app/pets.json, app/credits.json.

The competition data may not be published, so nothing here comes from it. Names, stories, ages and care status are made
up; breed codes follow the dataset's numbering because the model reads them. Photos are in app/img, resized once from the
pages below with `python src/demo_pets.py --photos DIR` (DIR holds ID.jpg originals).
"""
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parents[1]
MIXED, DSH, DMH = (307, "mixed breed"), (266, "domestic short hair"), (265, "domestic medium hair")
F = "https://www.flickr.com/photos/"
K = "https://stocksnap.io/photo/"
# id: name, type (1 dog, 2 cat), age in months, breed, gender (1 M, 2 F), size, fur, vaccinated, dewormed, sterilised
# (1 yes, 2 no), health (1 healthy, 2 minor injury), fee, photos listed, months shown as sponsored, text, creator, page
P = {
 "roti": ("Roti", 1, 60, MIXED, 1, 2, 2, 1, 1, 1, 1, 0, 1, 1, "Roti walks well on a lead and leans on anyone who sits down. He is calm indoors and patient with children.", "Lottie's pets & stuff", F + "36943025@N07/26381504586"),
 "kopi": ("Kopi", 1, 48, MIXED, 1, 3, 3, 1, 1, 1, 1, 100, 1, 1, "Kopi came in with a matted coat and now loves being brushed. He is shy for ten minutes, then follows you everywhere.", "ela haney", K + "black-puppy-WR0AOMZ11V"),
 "satay": ("Satay", 1, 30, MIXED, 2, 2, 1, 2, 1, 2, 1, 0, 2, 0, "Satay was found near a night market. She is gentle, eats well and gets on with other dogs.", "cogdogblog", F + "37996646802@N01/916815136"),
 "jagung": ("Jagung", 1, 72, (20, "Beagle"), 1, 2, 1, 1, 1, 1, 1, 150, 1, 2, "Jagung is a quiet older beagle who naps after breakfast. He would suit a home without stairs.", "Joe deSousa", K + "dog-face-WOSSKLZCNA"),
 "bijan": ("Bijan", 1, 36, MIXED, 2, 2, 2, 1, 1, 2, 1, 50, 3, 1, "Bijan greets everyone at the gate. She knows sit and wait, and needs a daily run.", "Lottie's pets & stuff", F + "36943025@N07/26381524566"),
 "bantal": ("Bantal", 1, 84, (182, "Pug"), 1, 1, 1, 1, 1, 1, 1, 200, 2, 0, "Bantal snores, follows the sun around the room and is happiest beside a person.", "Patrycja Tomaszczyk", K + "dog-sleeping-824XB7BXYU"),
 "mentega": ("Mentega", 1, 24, (72, "Corgi"), 2, 2, 2, 1, 1, 2, 1, 100, 4, 0, "Mentega is bright and food-mad. Her owner moved abroad and could not take her.", "Lottie's pets & stuff", F + "36943025@N07/26407452085"),
 "domino": ("Domino", 1, 5, (100, "French Bulldog"), 1, 1, 1, 1, 1, 2, 1, 150, 3, 0, "Domino is a playful puppy who is learning not to chew shoes.", "freestocks.org", F + "135396164@N05/22615200151"),
 "lompat": ("Lompat", 1, 3, (128, "Jack Russell Terrier"), 1, 1, 1, 2, 1, 2, 1, 0, 3, 0, "Lompat jumps at everything that moves and then falls asleep on your feet.", "Margo Brodowicz", K + "dog-puppy-8MNEFJ1N2M"),
 "keria": ("Keria", 1, 2, MIXED, 2, 2, 1, 2, 2, 2, 1, 0, 2, 0, "Keria was left in a box with her sisters, who have homes already. She is healthy and curious.", "Torsten Dettlaff", K + "animals-puppy-OOH59BAHBL"),
 "rambutan": ("Rambutan", 1, 18, (240, "Yorkshire Terrier"), 1, 1, 3, 1, 1, 1, 1, 200, 4, 0, "Rambutan is small, loud and very loyal. He is used to flats and lifts.", "Lottie's pets & stuff", F + "36943025@N07/26315093652"),
 "petai": ("Petai", 2, 48, (299, "tabby"), 1, 2, 1, 1, 1, 1, 1, 50, 1, 2, "Petai watches everything from the top of the fridge. He is steady with other cats.", "Burnt Pineapple Productions", F + "51686021@N07/42700002412"),
 "kelabu": ("Kelabu", 2, 30, DSH, 1, 2, 1, 1, 1, 1, 1, 0, 1, 0, "Kelabu walks up to strangers and asks for his chin to be scratched.", "0959kedi", F + "200064604@N08/55051219667"),
 "halia": ("Halia", 2, 24, DSH, 2, 2, 1, 1, 1, 2, 1, 0, 2, 0, "Halia sat on our window ledge until we let her in. She is quiet and very clean.", "0959kedi", F + "200064604@N08/54799055502"),
 "kapas": ("Kapas", 2, 12, DSH, 2, 2, 1, 2, 2, 2, 1, 0, 1, 0, "Kapas lived beside a car park. She is wary at first and comes when she hears a tin open.", "Abdulla Al Muhairi", F + "57866029@N00/53545170305"),
 "kunyit": ("Kunyit", 2, 14, DSH, 1, 2, 1, 2, 1, 2, 2, 0, 1, 0, "Kunyit has a healed scratch on one ear and a loud purr. He likes sitting in doorways.", "Abdulla Al Muhairi", F + "57866029@N00/55041008185"),
 "congkak": ("Congkak", 2, 18, DSH, 1, 2, 1, 1, 1, 1, 1, 0, 2, 0, "Congkak sleeps on desks and helps with paperwork. He would enjoy a home office.", "Daria Nepriakhina", K + "cat-kitten-LFS1OAX12D"),
 "belang": ("Belang", 2, 24, (247, "Bengal"), 1, 2, 1, 1, 1, 1, 1, 150, 3, 0, "Belang is quick and clever and needs toys, height and company.", "Caleb Woods", K + "cat-kitten-534P87FLH7"),
 "malam": ("Malam", 2, 36, (252, "Burmese"), 2, 2, 1, 1, 1, 1, 1, 100, 2, 1, "Malam likes warm shelves and one person at a time.", "L's pets & stuff", F + "36943025@N07/16951470676"),
 "cendol": ("Cendol", 2, 3, (292, "Siamese"), 2, 1, 2, 2, 1, 2, 1, 50, 3, 0, "Cendol is a chatty kitten who already uses her litter tray.", "Nirzar Pangarkar", K + "cat-kitten-0A5CNJCGRF"),
 "intip": ("Intip", 2, 2, (299, "tabby"), 1, 1, 1, 2, 1, 2, 1, 0, 3, 0, "Intip hides behind cushions and pounces on whoever walks past.", "Ghost Presenter", K + "kitten-animal-H7SQ64KL6T"),
 "awan": ("Awan", 2, 4, (247, "Bengal"), 2, 1, 1, 1, 1, 2, 1, 50, 2, 0, "Awan plays hard and sleeps harder. She is used to children.", "Paul", K + "cat-kitten-W06FFX40Q5"),
}
FIELDS = ["Name", "Type", "Age", None, "Gender", "MaturitySize", "FurLength", "Vaccinated", "Dewormed", "Sterilized", "Health",
          "Fee", "PhotoAmt", "Sample", "Description"]


def main():
    pets, credits = [], []
    for pid, v in P.items():
        d = {"PetID": pid, **{k: x for k, x in zip(FIELDS, v) if k}, "Breed1": v[3][0], "Breed2": 0, "BreedName": v[3][1], "Quantity": 1, "VideoAmt": 0}
        pets.append(d)
        credits.append({"id": pid, "creator": v[15], "page": v[16], "license": "CC0 1.0"})
    assert all(c["page"] and c["creator"] for c in credits), "every photo needs its source"
    (HERE / "app/pets.json").write_text(json.dumps(pets, ensure_ascii=False, indent=0))
    (HERE / "app/credits.json").write_text(json.dumps(credits, ensure_ascii=False, indent=0))
    if "--photos" in sys.argv:
        from PIL import Image, ImageOps
        src = Path(sys.argv[sys.argv.index("--photos") + 1])
        (HERE / "app/img").mkdir(exist_ok=True)
        for pid in P:
            im = ImageOps.exif_transpose(Image.open(src / f"{pid}.jpg")).convert("RGB")
            im.thumbnail((900, 900))
            im.save(HERE / f"app/img/{pid}.jpg", quality=74, optimize=True)  # re-encoding drops EXIF
    print(len(pets), "pets")


if __name__ == "__main__":
    main()
