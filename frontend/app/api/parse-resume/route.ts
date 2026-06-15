import PDFParser from "pdf2json";

export const runtime = "nodejs";

function parsePdfBuffer(buffer: Buffer): Promise<string> {
  return new Promise((resolve, reject) => {
    const pdfParser = new PDFParser(null, true);

    pdfParser.on("pdfParser_dataError", (errData) => {
      const error =
        errData instanceof Error
          ? errData
          : "parserError" in errData
            ? errData.parserError
            : new Error("Failed to parse PDF");
      reject(error);
    });

    pdfParser.on("pdfParser_dataReady", () => {
      resolve(pdfParser.getRawTextContent());
    });

    pdfParser.parseBuffer(buffer);
  });
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return Response.json({ error: "No file provided" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const text = await parsePdfBuffer(buffer);

    return Response.json({ text });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to parse PDF";

    return Response.json({ error: message }, { status: 422 });
  }
}
