"""
PROJETO VÉRTICE — Script Auxiliar em Python
Importa uma base completa da Bíblia em Português (formato JSON livre:
lista de livros com {abbrev, name, chapters: [[versos...]]}) para o Supabase.

Uso:
  pip install requests
  set SUPABASE_URL=https://mbthmierjbfzadulormk.supabase.co
  set SUPABASE_SERVICE_ROLE_KEY=sua_chave_service_role
  python scripts/import_full_bible.py caminho/para/biblia_pt.json
"""

import json
import os
import sys
import requests

BATCH_SIZE = 500


def main():
    if len(sys.argv) < 2:
        print("Uso: python scripts/import_full_bible.py <arquivo_biblia.json>")
        sys.exit(1)

    supabase_url = os.environ.get("SUPABASE_URL")
    service_key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY")
    if not supabase_url or not service_key:
        print("Defina SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY nas variáveis de ambiente.")
        sys.exit(1)

    headers = {
        "apikey": service_key,
        "Authorization": f"Bearer {service_key}",
        "Content-Type": "application/json",
        "Prefer": "resolution=merge-duplicates",
    }

    with open(sys.argv[1], "r", encoding="utf-8-sig") as f:
        books = json.load(f)

    book_rows = []
    verse_rows = []

    for idx, book in enumerate(books, start=1):
        testament = "AT" if idx <= 39 else "NT"
        chapters = book["chapters"]
        book_rows.append(
            {
                "id": idx,
                "name": book["name"],
                "abbrev": book["abbrev"],
                "testament": testament,
                "chapters_count": len(chapters),
            }
        )
        for ch_idx, verses in enumerate(chapters, start=1):
            for v_idx, text in enumerate(verses, start=1):
                verse_rows.append(
                    {
                        "book_id": idx,
                        "chapter": ch_idx,
                        "verse": v_idx,
                        "content": text,
                    }
                )

    r = requests.post(f"{supabase_url}/rest/v1/bible_books", headers=headers, json=book_rows, timeout=60)
    r.raise_for_status()
    print(f"Livros importados: {len(book_rows)}")

    for i in range(0, len(verse_rows), BATCH_SIZE):
        chunk = verse_rows[i : i + BATCH_SIZE]
        r = requests.post(f"{supabase_url}/rest/v1/bible_verses", headers=headers, json=chunk, timeout=60)
        r.raise_for_status()
        print(f"Versículos enviados: {min(i + BATCH_SIZE, len(verse_rows))}/{len(verse_rows)}")

    print("Importação concluída com sucesso!")


if __name__ == "__main__":
    main()
