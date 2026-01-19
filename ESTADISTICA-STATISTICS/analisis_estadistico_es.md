# Documentación: statistical_analysis.py

## Resumen

Script para realizar un análisis estadístico simplificado comparando asistentes de programación (Copilot, Tabnine, Qodo.ai). Genera estadísticas descriptivas, pruebas de hipótesis (Kruskal-Wallis), gráficos y un archivo Excel con resultados.

## Requisitos

- Python 3.8+
- pandas
- numpy
- matplotlib
- seaborn
- scipy
- openpyxl

Instalación rápida:

```bash
pip install pandas numpy matplotlib seaborn scipy openpyxl
```

## Archivo de entrada

El script espera un archivo Excel llamado `resultados-results.xlsx` en el mismo directorio. Columnas esperadas (nombres exactos):

- `Asistente` (p. ej. Copilot, Tabnine, Qodo.ai)
- `Tarea` o `Dificultad` (se renombra a `Dificultad` internamente; valores: Fácil, Medio, Difícil)
- `Lenguaje` (p. ej. Java, Javascript)
- `Vulnerabilidades`
- `Bugs`
- `Code Smells` (puede contener un espacio NO-ROMPIBLE)
- `Duplicación`
- `Complejidad Cognitiva`
- `puntos críticos de seguridad`
- `Pruebas (%)`
- `Correcciones`
- `Tiempo (min)` (puede contener un espacio NO-ROMPIBLE)

Nota: algunos nombres en el código usan caracteres de espacio no rompible (NBSP). Si encuentra errores al cargar columnas, revise y normalice los nombres de columna en su Excel.

## Salidas

- Carpeta `graficos_simple/` con imágenes PNG (varios gráficos y tabla resumen).
- Archivo `resultados_simple.xlsx` con hojas: `Datos_Originales`, `Estadisticas`, `Victorias`.

## Uso

Ejecutar desde la línea de comandos:

```bash
python statistical_analysis.py
```

El script crea la carpeta de gráficos si no existe, carga `resultados_de_tesis.xlsx`, ejecuta análisis, genera gráficos y exporta resultados.

## Funciones principales

- `cargar_datos()` — Carga `resultados_de_tesis.xlsx` y renombra `Tarea` → `Dificultad`.
- `definir_metricas()` — Retorna diccionario con métricas y dirección (`mayor`/`menor`).
- `calcular_estadisticas(df, metricas)` — Calcula promedios, desviaciones y corre la prueba Kruskal-Wallis por métrica. Retorna DataFrame de resultados.
- `contar_victorias(df_resultados)` — Cuenta en cuántas métricas gana cada asistente (excluye empates).
- `grafico_01_comparacion_metricas(df, metricas)` — Genera gráficos de calidad y eficacia (02 PNG).
- `grafico_02_victorias(victorias)` — Genera gráfico horizontal de victorias (03 PNG).
- `grafico_03_significancia(df_resultados)` — Genera gráfico de significancia (04 PNG).
- `grafico_04_por_lenguaje(df, metricas)` — Compara `Pruebas (%)` por lenguaje (05 PNG).
- `grafico_05_por_dificultad(df)` — Compara `Pruebas (%)` por dificultad (06 PNG).
- `grafico_06_tabla_resumen(df_resultados, victorias)` — Crea y guarda la tabla resumen (07 PNG).
- `exportar_excel(df, df_resultados, victorias)` — Exporta `resultados_simple.xlsx`.

## Ejemplo rápido

1. Coloque `resultados_de_tesis.xlsx` junto a `statistical_analysis.py`.
2. Ejecute `python statistical_analysis.py`.
3. Revise `graficos_simple/` y `resultados_simple.xlsx`.

## Consejos y notas

- Si hay problemas con nombres de columnas (espacios invisibles), abra el Excel y renombre columnas para que coincidan exactamente con la lista anterior.
- La prueba estadística usada es Kruskal-Wallis (no paramétrica). Si todos los valores son idénticos para una métrica, la prueba se omitirá para esa métrica.
- Valores faltantes en las columnas pueden provocar errores; revise y complete datos antes de ejecutar.
