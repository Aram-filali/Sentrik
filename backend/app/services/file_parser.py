import pandas as pd
import chardet 
from pathlib import Path
from typing import Dict, List, Optional, Tuple
import logging

logging.basicConfig(
    level=logging.INFO,
    format='%(message)s' 
)
logger= logging.getLogger(__name__)

class FileParser:
    def __init__(self):
        self.supported_formats=[".csv", ".xlsx", ".xls"]

        self.review_columns= [
            "review","avis","comment", "commentaire", "feedback",
            "texte", "text", "message","description", "opinion"
        ]

        self.rating_columns= [
            "rating", "note", "score", "stars", "etoiles", "evaluation", "notation"
        ]

    def detect_encoding(self, file_path: Path) -> str:
        try:
            with open(file_path, 'rb') as f:
                raw_data= f.read(10000)
                result= chardet.detect(raw_data)
                encoding =result['encoding']
                confidence = result ['confidence']

                logger.info(f"Encodage detecté: {encoding} (confidence: {confidence:.0%})")

                if confidence <0.7:
                    logger.warning(f" confidence faible, utilisation UTF-8 par defaut")
                    return 'utf-8'
                
                return encoding
            
        except Exception as e:
            logger.error(f" Erreur detection encodage: {e}")
            return 'utf-8'
        
    def read_file(self, file_path: Path) -> pd.DataFrame:
        file_extension = file_path.suffix.lower()

        if file_extension not in self.supported_formats:
            raise ValueError(f"Format non supporté: {file_extension}")

        try:
            if file_extension == '.csv':
                encoding = self.detect_encoding(file_path)
                try:
                    df = pd.read_csv(file_path, encoding=encoding, sep=',')
                except:
                    try:
                        df = pd.read_csv(file_path, encoding=encoding, sep=';')
                    except:
                        df = pd.read_csv(file_path, encoding=encoding, sep='\t')

            elif file_extension == '.xlsx':
                try:
                    df = pd.read_excel(file_path, engine='openpyxl')
                except Exception as e:
                    logger.error(f"Erreur lecture .xlsx: {e}")
                    raise ValueError("Impossible de lire le fichier .xlsx, vérifiez qu'il n'est pas corrompu.")

            elif file_extension == '.xls':
                try:
                    import xlrd
                except ImportError:
                    raise ImportError(
                        "Pour lire les fichiers .xls, installez xlrd>=2.0.1 : pip install xlrd"
                    )
                try:
                    df = pd.read_excel(file_path, engine='xlrd')
                except Exception as e:
                    logger.error(f"Erreur lecture .xls: {e}")
                    raise ValueError("Impossible de lire le fichier .xls, vérifiez qu'il n'est pas corrompu.")

            logger.info(f"Fichier lu: {len(df)} lignes, {len(df.columns)} colonnes")
            logger.info(f"Colonnes: {list(df.columns)}")
            return df

        except Exception as e:
            logger.error(f"Erreur lecture fichier: {e}")
            raise


    def detect_columns(self, df: pd.DataFrame) -> Tuple[Optional[str], Optional[str]]:
        columns_lower= {col: col.lower().strip() for col in df.columns}
        review_col= None
        for col_name, col_lower in columns_lower.items():
            if any(keyword in col_lower for keyword in self.review_columns):
                review_col = col_name
                logger.info(f" Colonne avis detectée: '{review_col}'")
                break
        if review_col is None:
            for col in df.columns:
                if df[col].dtype == 'object':
                    review_col = col
                    logger.info(f" Colonne avis supposée: '{review_col}' (premiere colonne texte)")
                    break

        
        rating_col= None 
        for col_name, col_lower in columns_lower.items():
            if any(keyword in col_lower for keyword in self.rating_columns):
                rating_col= col_name
                logger.info(f" Colonne note detectée: '{rating_col}'")
                break
        
        if rating_col is None:
            for col in df.columns:
                if pd.api.types.is_numeric_dtype(df[col]):
                    min_val= df[col].min()
                    max_val= df[col].max()
                    if 1<= min_val and max_val <=5:
                        rating_col= col
                        logger.info(f" Colonne note supposée: '{rating_col}' (valeurs 1-5)")

        return review_col, rating_col
    
    def clean_data(self, df: pd.DataFrame, review_col:str, rating_col: Optional[str] = None) -> pd.DataFrame:
        logger.info(f"Nettoyage de données..")

        df_clean=df.copy()

        initial_count = len(df_clean)
        df_clean= df_clean[df_clean[review_col].notna()]
        df_clean= df_clean[df_clean[review_col].astype(str).str.strip() != '']
        removed = initial_count - len(df_clean)
        if removed > 0:
            logger.info(f" {removed} lignes vides supprimées")

        df_clean[review_col]= df_clean[review_col].astype(str).str.strip()

        initial_count =len(df_clean)
        df_clean= df_clean.drop_duplicates(subset=[review_col])
        duplicates= initial_count - len (df_clean)
        if duplicates >0:
            logger.info(f" {duplicates} doublons supprimés")


        if rating_col and rating_col in df_clean.columns:
            df_clean[rating_col]= pd.to_numeric(df_clean[rating_col], errors='coerce')

            initial_count = len(df_clean)
            df_clean = df_clean[
                (df_clean[rating_col] >=1) &
                (df_clean[rating_col] <= 5)
            ] 

            invalid = initial_count - len(df_clean)
            if invalid > 0:
                logger.info(f" {invalid} notes invalides supprimées")

        logger.info(f" Nettoyage terminé: {len(df_clean)} lignes conservées")
        return df_clean
    
    def parse_file(self, file_path: Path) -> Dict:
        try:
            df= self.read_file(file_path)

            review_col, rating_col= self.detect_columns(df)

            if review_col is None:
                raise ValueError("Impossible de detecter la colonne d'avis")
            
            df_clean= self.clean_data(df, review_col, rating_col)

            result= {
                "dataframe": df_clean,
                "review_column": review_col,
                "rating_column": rating_col,
                "total_reviews": len(df_clean),
                "columns": list(df_clean.columns),
                "success":True
            }

            logger.info(f" Parsing reussi: {result['total_reviews']} avis prets a analyser")
            return result
        except Exception as e:
            logger.error(f" Erreur parsing: {e}")
            raise


# TESTS MANUELS

if __name__=="__main__":
    print("\n" + "="*60)
    print("🧪 TESTS FILE PARSER")
    print("="*60 + "\n")

    import os
    test_data = """review,rating
"Excellent produit, très satisfait !",5
"Décevant, mauvaise qualité",2
"Correct pour le prix",3
"",4
"Super !",5
"Super !",5
"Nul, arnaque",1
"""
    
#"""review,rating
#"Excellent produit avec une très belle qualité et un service client réactif. Je recommande vivement ce produit à tous mes amis et ma famille. Livraison rapide et soignée.",5
#"Produit décevant avec une mauvaise qualité de fabrication. Le service après-vente ne répond pas et le remboursement est impossible. À fuir absolument !",1
#"Conforme à la description, rien d'exceptionnel mais fait le job correctement pour le prix payé.",3
#"""

    test_file = Path("test_review.csv")
    with open(test_file, "w", encoding="utf-8") as f:
        f.write(test_data)

    print(f" Fichier de test crée: {test_file}\n")

    parser=FileParser()

    try:
        result= parser.parse_file(test_file)

        print(f"\n📊 RÉSULTATS:")
        print(f"   Total avis: {result['total_reviews']}")
        print(f"   Colonne avis: '{result['review_column']}'")
        print(f"   Colonne note: '{result['rating_column']}'")
        print(f"   Colonnes: {result['columns']}")
        
        print(f"\n📄 APERÇU DES DONNÉES:")
        print(result['dataframe'].head())

    except Exception as e:
        print(f" erreur: {e}")
    finally:
        if test_file.exists():
            test_file.unlink()
            print(f"\n Fichier de test supprimé")

    print("\n" + "="*60)
    print("✅ TESTS TERMINÉS")
    print("="*60 + "\n")
    