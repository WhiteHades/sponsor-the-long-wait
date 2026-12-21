# Sponsor the Long Wait

Sponsor a rescued pet's wait by the month. A model predicts how long each animal will wait for adoption, the wall shows
the likely longest waits first, and months an animal no longer needs move to the next longest wait. Built for the Kaggle
"PetFinder AI Fur Good" hackathon.

![The sponsor wall](media/wall.jpg)

The app is static: the model (29 profile features, multinomial logistic regression) runs in the browser. Payments are
simulated, and pledges stay in the visitor's browser.

## Run

    cd app && python3 -m http.server 8000        # then open http://localhost:8000

## Test

    node tests/ledger.mjs                        # rules for pledges, adoption and moved months
    python tests/make_parity.py                  # optional: rebuild the parity cases
    node tests/parity.mjs                        # browser model against the Python features
    python3 tests/serve.py 8000 &
    node tests/e2e.cjs http://127.0.0.1:8000/ PATH_TO_PLAYWRIGHT_CORE   # every flow in Chrome, desktop and phone

## Retrain

Join the [PetFinder.my Adoption Prediction](https://www.kaggle.com/competitions/petfinder-adoption-prediction) competition,
unpack its data to `data/petfinder-adoption-prediction/`, then run (Python with pandas, scikit-learn and LightGBM):

    python src/model.py --export app/model.json --report reports/validation.json
    python src/evidence.py

On held-out rescuers, 62% of the first tenth of the wall really waited over 100 days, against 27% in random order. See
`reports/`.

## Data and licence

No competition data is included. The demo animals are invented (`src/demo_pets.py`) and their photos are public domain
(CC0), listed in `app/credits.json`. Code: MIT.
