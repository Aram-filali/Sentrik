# 🧪 Tests API FeedbackIQ

## Postman Collection

La collection Postman complète est disponible dans `postman_collection.json`.

### Importer la collection

1. Ouvre Postman
2. File → Import
3. Sélectionne `postman_collection.json`

### Exécuter les tests

1. Créer un environnement `Local Development`
2. Ajouter la variable `BASE_URL = http://localhost:8000`
3. Lancer le Collection Runner
4. Résultat attendu : **9 tests passed**

### Tests inclus

1. ✅ Health Check
2. ✅ Upload CSV
3. ✅ Analyze Reviews
4. ✅ Get Analysis Results
5. ✅ Error: Non-existent analysis
6. ✅ Error: Upload without file
7. ✅ Error: Invalid file type