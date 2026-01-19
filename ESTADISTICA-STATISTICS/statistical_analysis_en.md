# Documentation: statistical_analysis.py

## Summary
Script to perform a simplified statistical analysis comparing programming assistants (Copilot, Tabnine, Qodo.ai). It produces descriptive statistics, hypothesis tests (Kruskal-Wallis), charts, and an Excel file with results.

## Requirements
- Python 3.8+
- pandas
- numpy
- matplotlib
- seaborn
- scipy
- openpyxl

Quick install:

```bash
pip install pandas numpy matplotlib seaborn scipy openpyxl
```

## Input file
The script expects an Excel file named `resultados_de_tesis.xlsx` in the same directory. Expected column names (exact):

- `Asistente` (e.g., Copilot, Tabnine, Qodo.ai)
- `Tarea` or `Dificultad` (renamed internally to `Dificultad`; values: Fácil, Medio, Difícil)
- `Lenguaje` (e.g., Java, Javascript)
- `Vulnerabilidades`
- `Bugs`
- `Code Smells` (may contain a non-breaking space)
- `Duplicación`
- `Complejidad Cognitiva`
- `puntos críticos de seguridad`
- `Pruebas (%)`
- `Correcciones`
- `Tiempo (min)` (may contain a non-breaking space)

Note: some column names in the code use non-breaking spaces (NBSP). If you get errors loading columns, inspect and normalize column names in your Excel file.

## Outputs
- Folder `graficos_simple/` with PNG images (various charts and summary table).
- File `resultados_simple.xlsx` with sheets: `Datos_Originales`, `Estadisticas`, `Victorias`.

## Usage
Run from the command line:

```bash
python statistical_analysis.py
```

The script will create the graphics folder if it does not exist, load `resultados_de_tesis.xlsx`, run the analysis, generate charts, and export results.

## Main functions
- `cargar_datos()` — Loads `resultados_de_tesis.xlsx` and renames `Tarea` → `Dificultad`.
- `definir_metricas()` — Returns a dict with metrics and direction (`mayor`/`menor`).
- `calcular_estadisticas(df, metricas)` — Computes means, std deviations and runs Kruskal-Wallis test per metric. Returns a results DataFrame.
- `contar_victorias(df_resultados)` — Counts how many metrics each assistant wins (ties excluded).
- `grafico_01_comparacion_metricas(df, metricas)` — Generates quality and efficacy charts (PNG files).
- `grafico_02_victorias(victorias)` — Generates horizontal bar chart of victories.
- `grafico_03_significancia(df_resultados)` — Generates significance chart.
- `grafico_04_por_lenguaje(df, metricas)` — Compares `Pruebas (%)` by programming language.
- `grafico_05_por_dificultad(df)` — Compares `Pruebas (%)` by difficulty level.
- `grafico_06_tabla_resumen(df_resultados, victorias)` — Creates and saves the summary table image.
- `exportar_excel(df, df_resultados, victorias)` — Exports `resultados_simple.xlsx`.

## Quick example
1. Place `resultados_de_tesis.xlsx` next to `statistical_analysis.py`.
2. Run `python statistical_analysis.py`.
3. Check `graficos_simple/` and `resultados_simple.xlsx`.

## Notes and tips
- If you have column name issues (invisible spaces), open the Excel and rename columns to match the list above exactly.
- The statistical test used is Kruskal-Wallis (non-parametric). If all values are identical for a metric, the test is skipped for that metric.
- Missing values in columns may cause errors; validate and complete data before running.

## Next steps
If you want, I can add column validation, CLI options, or a main README with installation instructions.
