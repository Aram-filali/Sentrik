from app.services.sentiment_analyzer import get_sentiment_analyzer

print("=" *60)
print("🤖 TEST DU MODÈLE D'ANALYSE DE SENTIMENT")
print("=" * 60)

analyzer= get_sentiment_analyzer()

print("\n Modele chargé")

test_cases =[
    # Positifs
    "Super produit, j'adore ! Livraison rapide et qualité au top.",
    "Excellent service client, très satisfait de mon achat.",
    "Produit conforme à la description, je recommande vivement !",
    
    # Négatifs
    "Très déçu, produit cassé à la réception. Service client inexistant.",
    "Qualité médiocre, ne correspond pas du tout à la description.",
    "Arnaque totale ! Livraison en retard et produit défectueux.",
    
    # Neutres
    "Produit correct, rien d'exceptionnel mais fait le job.",
    "Prix un peu élevé mais qualité acceptable.",
    "Livraison ok, produit moyen, sans plus.",
    
    # Cas limites
    ""  # Texte vide
]

print("Resultats des tests: \n")

for i, text in enumerate(test_cases,1):
    if not text:
        print(f" Test {i}: [TEXTE VIDE]")
    else:
        print(f" Test {i}: {text[:60]}...")
    result = analyzer.analyze(text)

    sentiment= result['sentiment']
    confidence = result['confidence']
    raw_label= result['raw_label']

    emoji= "😊" if sentiment == "positive" else "😞" if sentiment == "negative" else "😐"

    print(f"  -> Sentiment: {sentiment.upper()} {emoji}")
    print(f"  -> Confidence: {confidence *100:.0f}%")
    print(f"  -> Label brut: {raw_label}")

    if 'error' in result:
        print(f" Erreur: {result['error']}")

    print()
print("=" * 60)
print("✅ TESTS TERMINÉS !")
print("=" * 60)