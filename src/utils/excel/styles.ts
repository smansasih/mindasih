import { Worksheet } from "exceljs";

export function styleHeaderRow(
  worksheet: Worksheet,
  rowNumber: number = 1
) {
  const row = worksheet.getRow(rowNumber);

  row.height = 24;

  row.eachCell((cell) => {
    cell.font = {
      bold: true,
      color: {
        argb: "FFFFFFFF",
      },
    };

    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: {
        argb: "FF1E3A8A",
      },
    };

    cell.alignment = {
      vertical: "middle",
      horizontal: "center",
    };

    cell.border = {
      top: {
        style: "thin",
      },
      left: {
        style: "thin",
      },
      bottom: {
        style: "thin",
      },
      right: {
        style: "thin",
      },
    };
  });
}

export function autoWidth(worksheet: Worksheet) {
  worksheet.columns.forEach((column) => {
    let maxLength = 12;

    column.eachCell?.({ includeEmpty: true }, (cell) => {
      const value = cell.value?.toString() ?? "";

      maxLength = Math.max(maxLength, value.length + 4);
    });

    column.width = maxLength;
  });
}