import base64
import fitz
import io
import shutil
import unittest
import zipfile

from main import DocumentParseError, parse_upload


def create_pdf(text: str) -> bytes:
    document = fitz.open()
    page = document.new_page(width=612, height=792)
    if text:
        page.insert_text((72, 72), text, fontname="helv")
    return document.tobytes()


class ParseUploadTests(unittest.TestCase):
    def test_parses_positioned_text_and_page_size(self) -> None:
        result = parse_upload("resume.pdf", create_pdf("PROFESSIONAL SUMMARY\nSoftware developer"))
        self.assertEqual(result["document"]["version"], 1)
        self.assertEqual(result["document"]["sourceFormat"], "pdf")
        self.assertEqual(result["document"]["pages"][0]["width"], 612)
        text = next(
            element
            for element in result["document"]["pages"][0]["elements"]
            if element["type"] == "text"
        )
        self.assertIn("Software developer", text["text"])
        self.assertGreater(text["bounds"]["x"], 0)
        self.assertTrue(text["runs"])
        self.assertIsNone(result["previewPdfBase64"])

    def test_rejects_scanned_pdf_without_text(self) -> None:
        with self.assertRaisesRegex(DocumentParseError, "no selectable text"):
            parse_upload("scan.pdf", create_pdf(""))

    def test_rejects_oversized_files_before_parsing(self) -> None:
        with self.assertRaisesRegex(DocumentParseError, "5 MB"):
            parse_upload("resume.pdf", b"x" * (5 * 1024 * 1024 + 1))

    def test_rejects_unsupported_file_extensions(self) -> None:
        with self.assertRaisesRegex(DocumentParseError, "PDF or DOCX"):
            parse_upload("resume.txt", b"text")

    def test_indexes_images_shapes_and_links(self) -> None:
        document = fitz.open()
        page = document.new_page(width=612, height=792)
        page.insert_text((72, 72), "Resume", fontname="helv")
        page.draw_line((50, 100), (150, 100), color=(0, 0, 1))
        page.draw_rect(fitz.Rect(50, 120, 150, 150), color=(1, 0, 0))
        page.insert_link(
            {
                "kind": fitz.LINK_URI,
                "from": fitz.Rect(50, 160, 150, 180),
                "uri": "https://example.com",
            }
        )
        pixel = base64.b64decode(
            "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j8ioAAAAASUVORK5CYII="
        )
        page.insert_image(fitz.Rect(200, 50, 220, 70), stream=pixel)
        content = document.tobytes()
        document.close()

        parsed = parse_upload("resume.pdf", content)["document"]
        types = {element["type"] for element in parsed["pages"][0]["elements"]}
        self.assertTrue({"text", "image", "shape", "link"}.issubset(types))
        image = next(
            element for element in parsed["pages"][0]["elements"] if element["type"] == "image"
        )
        self.assertIn(image["resourceId"], parsed["resources"])

    @unittest.skipUnless(shutil.which("soffice"), "LibreOffice is only included in the service image")
    def test_converts_docx_and_returns_preview_pdf(self) -> None:
        contents = {
            "[Content_Types].xml": (
                '<?xml version="1.0" encoding="UTF-8"?>'
                '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
                '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
                '<Default Extension="xml" ContentType="application/xml"/>'
                '<Override PartName="/word/document.xml" '
                'ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>'
                "</Types>"
            ),
            "_rels/.rels": (
                '<?xml version="1.0" encoding="UTF-8"?>'
                '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
                '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" '
                'Target="word/document.xml"/>'
                "</Relationships>"
            ),
            "word/document.xml": (
                '<?xml version="1.0" encoding="UTF-8"?>'
                '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'
                "<w:body><w:p><w:r><w:t>Resume text</w:t></w:r></w:p>"
                "<w:sectPr/></w:body></w:document>"
            ),
        }
        stream = io.BytesIO()
        with zipfile.ZipFile(stream, "w") as archive:
            for name, text in contents.items():
                archive.writestr(name, text)

        parsed = parse_upload("resume.docx", stream.getvalue())
        self.assertEqual(parsed["document"]["sourceFormat"], "docx")
        self.assertIsInstance(parsed["previewPdfBase64"], str)


if __name__ == "__main__":
    unittest.main()
