type PdfSection = {
  heading: string;
  lines: string[];
};

type SaveActivityAsPdfOptions = {
  title: string;
  subtitle?: string;
  filename: string;
  sections: PdfSection[];
};

export function saveActivityAsPdf({
  title,
  subtitle,
  filename,
  sections,
}: SaveActivityAsPdfOptions) {
  if (typeof window === "undefined") {
    return;
  }

  const printWindow = window.open("", "_blank", "noopener,noreferrer,width=960,height=760");

  if (!printWindow) {
    window.alert("팝업이 막혀 있어요. 팝업을 허용한 뒤 다시 시도해 주세요.");
    return;
  }

  const documentTitle = escapeHtml(filename);
  const sectionHtml = sections
    .map(
      (section) => `
        <section>
          <h2>${escapeHtml(section.heading)}</h2>
          ${section.lines.map((line) => `<p>${escapeHtml(line)}</p>`).join("")}
        </section>
      `,
    )
    .join("");

  printWindow.document.write(`<!doctype html>
<html lang="ko">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${documentTitle}</title>
    <style>
      body {
        margin: 0;
        padding: 40px;
        background: #fffdf7;
        color: #1f3140;
        font-family: "Nanum Gothic", "Pretendard", sans-serif;
        line-height: 1.8;
      }
      .paper {
        max-width: 840px;
        margin: 0 auto;
        padding: 36px;
        border-radius: 28px;
        background: white;
        box-shadow: 0 12px 48px rgba(45, 73, 96, 0.08);
      }
      h1 {
        margin: 0;
        font-size: 32px;
      }
      .subtitle {
        margin-top: 10px;
        color: #4f6475;
        font-size: 18px;
      }
      section {
        margin-top: 28px;
        padding-top: 24px;
        border-top: 2px solid #eef4f8;
      }
      h2 {
        margin: 0 0 12px;
        font-size: 22px;
      }
      p {
        margin: 0 0 10px;
        white-space: pre-wrap;
      }
      @media print {
        body {
          padding: 0;
          background: white;
        }
        .paper {
          box-shadow: none;
          border-radius: 0;
          max-width: none;
        }
      }
    </style>
  </head>
  <body>
    <main class="paper">
      <h1>${escapeHtml(title)}</h1>
      ${subtitle ? `<p class="subtitle">${escapeHtml(subtitle)}</p>` : ""}
      ${sectionHtml}
    </main>
  </body>
</html>`);
  printWindow.document.close();
  printWindow.focus();
  printWindow.onload = () => {
    printWindow.print();
  };
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
