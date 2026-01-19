# -*- coding: utf-8 -*-
"""
===============================================================================
ANÁLISIS ESTADÍSTICO SIMPLIFICADO PARA TESIS
===============================================================================

Título: Comparación de la Eficacia de Asistentes de Programación Basados en 
        Inteligencia Artificial: Un Estudio Experimental entre Github Copilot, 
        Tabnine y Qodo.AI

Pregunta de Investigación:
¿Cuál de los asistentes de programación basados en IA genera soluciones de 
código más eficaces y de mayor calidad en desarrollo de aplicaciones 
completas utilizando Java y JavaScript?

ENFOQUE: Análisis directo sin ponderaciones artificiales
- Promedios por métrica
- Pruebas estadísticas (Kruskal-Wallis)
- Conteo de victorias por métrica

===============================================================================
"""

import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns
from scipy import stats
import warnings
warnings.filterwarnings('ignore')

# Configuración
plt.style.use('seaborn-v0_8-whitegrid')
plt.rcParams['figure.dpi'] = 300
plt.rcParams['savefig.dpi'] = 300
plt.rcParams['font.size'] = 10

# Colores
COLORES = {
    'Copilot': '#0066FF',
    'Tabnine': '#6C5CE7', 
    'Qodo.ai': '#00B894'
}

def cargar_datos():
    """Carga los datos del Excel."""
    df = pd.read_excel('resultados_de_tesis.xlsx')
    df = df.rename(columns={'Tarea': 'Dificultad'})
    return df

def definir_metricas():
    """
    Define las métricas según los objetivos de la investigación.
    
    CALIDAD (SonarQube) - Objetivo específico 3:
    - Vulnerabilidades, Bugs, Code Smells, Duplicación, 
      Complejidad Cognitiva, Puntos críticos de seguridad
    
    EFICACIA (Validación funcional) - Objetivo general:
    - Pruebas unitarias (%)
    - Correcciones necesarias
    - Tiempo de desarrollo
    """
    
    metricas = {
        # Métricas de CALIDAD (SonarQube) - menor es mejor
        'Vulnerabilidades': 'menor',
        'Bugs': 'menor',
        'Code\xa0Smells': 'menor',
        'Duplicación': 'menor',
        'Complejidad Cognitiva': 'menor',
        'puntos críticos de seguridad': 'menor',
        
        # Métricas de EFICACIA - 
        'Pruebas (%)': 'mayor',           # mayor es mejor
        'Correcciones': 'menor',          # menor es mejor
        'Tiempo\xa0(min)': 'menor'        # menor es mejor
    }
    
    return metricas

def calcular_estadisticas(df, metricas):
    """Calcula estadísticas descriptivas y pruebas estadísticas."""
    
    asistentes = df['Asistente'].unique()
    resultados = []
    
    print("\n" + "="*80)
    print("ESTADÍSTICAS DESCRIPTIVAS Y PRUEBAS DE HIPÓTESIS")
    print("="*80)
    
    for metrica, direccion in metricas.items():
        print(f"\n{'─'*80}")
        print(f"📊 {metrica.replace(chr(160), ' ')}")
        print(f"   (Mejor = {direccion})")
        print(f"{'─'*80}")
        
        # Calcular promedios y desviaciones
        datos_metrica = {}
        for asist in asistentes:
            valores = df[df['Asistente'] == asist][metrica].values
            promedio = np.mean(valores)
            std = np.std(valores, ddof=1)
            datos_metrica[asist] = {'promedio': promedio, 'std': std, 'valores': valores}
            print(f"   {asist:12} → Promedio: {promedio:8.2f} (±{std:.2f})")
        
        # Determinar el mejor (detectando empates)
        promedios = {a: datos_metrica[a]['promedio'] for a in asistentes}
        
        if direccion == 'menor':
            mejor_valor = min(promedios.values())
            mejores_asistentes = [a for a, v in promedios.items() if v == mejor_valor]
        else:
            mejor_valor = max(promedios.values())
            mejores_asistentes = [a for a, v in promedios.items() if v == mejor_valor]
        
        # Si hay empate, marcar como "Empate"
        if len(mejores_asistentes) > 1:
            mejor = 'Empate'
            print(f"\n   ★ Empate entre: {', '.join(mejores_asistentes)}")
        else:
            mejor = mejores_asistentes[0]
            print(f"\n   ★ Mejor: {mejor}")
        
        # Prueba estadística (Kruskal-Wallis)
        grupos = [datos_metrica[a]['valores'] for a in asistentes]
        
        # Verificar si todos los valores son iguales
        todos_valores = np.concatenate(grupos)
        if np.all(todos_valores == todos_valores[0]):
            print(f"   ⚠ Todos los valores son idénticos - No se puede realizar prueba")
            p_valor = np.nan
            significativo = False
        else:
            stat, p_valor = stats.kruskal(*grupos)
            significativo = p_valor < 0.05
            print(f"\n   Prueba Kruskal-Wallis:")
            print(f"   H = {stat:.4f}, p = {p_valor:.4f}")
            print(f"   {'✓ SIGNIFICATIVO (p < 0.05)' if significativo else '✗ No significativo'}")
        
        resultados.append({
            'Métrica': metrica.replace(chr(160), ' '),
            'Mejor_es': direccion,
            'Copilot_promedio': datos_metrica['Copilot']['promedio'],
            'Copilot_std': datos_metrica['Copilot']['std'],
            'Tabnine_promedio': datos_metrica['Tabnine']['promedio'],
            'Tabnine_std': datos_metrica['Tabnine']['std'],
            'Qodo.ai_promedio': datos_metrica['Qodo.ai']['promedio'],
            'Qodo.ai_std': datos_metrica['Qodo.ai']['std'],
            'Mejor': mejor,
            'p_valor': p_valor,
            'Significativo': significativo
        })
    
    return pd.DataFrame(resultados)

def contar_victorias(df_resultados):
    """Cuenta en cuántas métricas gana cada asistente (excluyendo empates)."""
    
    victorias = {'Copilot': 0, 'Tabnine': 0, 'Qodo.ai': 0}
    empates = 0
    
    for _, row in df_resultados.iterrows():
        if row['Mejor'] == 'Empate':
            empates += 1
        else:
            victorias[row['Mejor']] += 1
    
    total_con_ganador = 9 - empates
    
    print("\n" + "="*80)
    print("RESUMEN: VICTORIAS POR MÉTRICA")
    print("="*80)
    
    for asist, wins in sorted(victorias.items(), key=lambda x: x[1], reverse=True):
        print(f"   {asist}: {wins} de {total_con_ganador} métricas (sin empates)")
    
    if empates > 0:
        print(f"   (Empates: {empates} métricas)")
    
    return victorias

def grafico_01_comparacion_metricas(df, metricas):
    """Gráfico de barras agrupadas para cada métrica."""
    
    # Separar en 2 figuras: Calidad y Eficacia
    metricas_calidad = ['Vulnerabilidades', 'Bugs', 'Code\xa0Smells', 
                        'Duplicación', 'Complejidad Cognitiva', 
                        'puntos críticos de seguridad']
    metricas_eficacia = ['Pruebas (%)', 'Correcciones', 'Tiempo\xa0(min)']
    
    asistentes = df['Asistente'].unique()
    
    # --- GRÁFICO DE CALIDAD ---
    fig, axes = plt.subplots(2, 3, figsize=(14, 9))
    axes = axes.flatten()
    
    for idx, metrica in enumerate(metricas_calidad):
        ax = axes[idx]
        promedios = [df[df['Asistente'] == a][metrica].mean() for a in asistentes]
        # Usar error estándar (SEM) en lugar de std para barras de error más proporcionales
        n_por_grupo = len(df[df['Asistente'] == asistentes[0]])
        sems = [df[df['Asistente'] == a][metrica].std() / np.sqrt(n_por_grupo) for a in asistentes]
        
        bars = ax.bar(asistentes, promedios, 
                     color=[COLORES[a] for a in asistentes],
                     edgecolor='white', linewidth=2)
        
        # Barras de error (SEM) solo si hay variación
        if max(sems) > 0:
            ax.errorbar(asistentes, promedios, yerr=sems, fmt='none', 
                       color='black', capsize=5)
        
        # Marcar el mejor (menor)
        mejor_idx = np.argmin(promedios)
        bars[mejor_idx].set_edgecolor('gold')
        bars[mejor_idx].set_linewidth(4)
        
        # Ajustar eje Y 
        max_val = max(promedios) if max(promedios) > 0 else 1
        max_con_error = max([p + s for p, s in zip(promedios, sems)]) if max(sems) > 0 else max_val
        ax.set_ylim(0, max_con_error * 1.25)
        
        nombre = metrica.replace(chr(160), ' ')
        ax.set_title(nombre, fontweight='bold', fontsize=11)
        ax.set_ylabel('Promedio')
        
        # Valores sobre barras (encima de las barras de error)
        for bar, val, sem in zip(bars, promedios, sems):
            altura_texto = val + sem + max_con_error * 0.05 if sem > 0 else val + max_val * 0.05
            ax.text(bar.get_x() + bar.get_width()/2, 
                   altura_texto,
                   f'{val:.1f}', ha='center', fontweight='bold')
    
    plt.suptitle('MÉTRICAS DE CALIDAD (SonarQube)\nMenor es mejor - Borde dorado = Mejor resultado', 
                 fontsize=13, fontweight='bold', y=1.02)
    plt.tight_layout()
    plt.savefig('graficos_simple/01_metricas_calidad.png', bbox_inches='tight')
    plt.close()
    
    # --- GRÁFICO DE EFICACIA ---
    fig, axes = plt.subplots(1, 3, figsize=(14, 5))
    
    direcciones = {'Pruebas (%)': 'mayor', 'Correcciones': 'menor', 'Tiempo\xa0(min)': 'menor'}
    
    for idx, metrica in enumerate(metricas_eficacia):
        ax = axes[idx]
        promedios = [df[df['Asistente'] == a][metrica].mean() for a in asistentes]
        stds = [df[df['Asistente'] == a][metrica].std() for a in asistentes]
        
        bars = ax.bar(asistentes, promedios,
                     color=[COLORES[a] for a in asistentes],
                     edgecolor='white', linewidth=2)
        
        if max(stds) > 0:
            ax.errorbar(asistentes, promedios, yerr=stds, fmt='none',
                       color='black', capsize=5)
        
        # Marcar el mejor
        if direcciones[metrica] == 'mayor':
            mejor_idx = np.argmax(promedios)
            subtitulo = '(Mayor es mejor)'
        else:
            mejor_idx = np.argmin(promedios)
            subtitulo = '(Menor es mejor)'
        
        bars[mejor_idx].set_edgecolor('gold')
        bars[mejor_idx].set_linewidth(4)
        
        nombre = metrica.replace(chr(160), ' ')
        ax.set_title(f'{nombre}\n{subtitulo}', fontweight='bold', fontsize=11)
        ax.set_ylabel('Promedio')
        
        # Ajustar eje Y considerando barras de error
        max_val = max(promedios)
        max_con_error = max([p + s for p, s in zip(promedios, stds)]) if max(stds) > 0 else max_val
        ax.set_ylim(0, max_con_error * 1.15)
        
        # Valores encima de las barras de error
        for bar, val, std in zip(bars, promedios, stds):
            altura_texto = val + std + max_con_error * 0.05 if std > 0 else val + max_val * 0.05
            ax.text(bar.get_x() + bar.get_width()/2,
                   altura_texto,
                   f'{val:.1f}', ha='center', fontweight='bold')
    
    plt.suptitle('MÉTRICAS DE EFICACIA\nBorde dorado = Mejor resultado', 
                 fontsize=13, fontweight='bold', y=1.05)
    plt.tight_layout()
    plt.savefig('graficos_simple/02_metricas_eficacia.png', bbox_inches='tight')
    plt.close()

def grafico_02_victorias(victorias):
    """Gráfico de barras con el conteo de victorias."""
    
    fig, ax = plt.subplots(figsize=(10, 6))
    
    asistentes = list(victorias.keys())
    wins = list(victorias.values())
    colores = [COLORES[a] for a in asistentes]
    
    # Ordenar por victorias
    orden = np.argsort(wins)[::-1]
    asistentes_ord = [asistentes[i] for i in orden]
    wins_ord = [wins[i] for i in orden]
    colores_ord = [colores[i] for i in orden]
    
    bars = ax.barh(asistentes_ord, wins_ord, color=colores_ord, 
                   edgecolor='white', linewidth=2, height=0.6)
    
    ax.set_xlabel('Número de métricas donde obtiene el mejor resultado', fontsize=11)
    ax.set_title('VICTORIAS POR MÉTRICA\n(De 9 métricas totales)', 
                 fontsize=13, fontweight='bold')
    ax.set_xlim(0, 9)
    
    # Valores en las barras
    for bar, val in zip(bars, wins_ord):
        ax.text(val + 0.2, bar.get_y() + bar.get_height()/2,
               f'{val}', va='center', fontweight='bold', fontsize=14)
    
    # Línea de empate
    ax.axvline(3, color='gray', linestyle='--', alpha=0.5, label='Empate (3)')
    ax.legend()
    
    plt.tight_layout()
    plt.savefig('graficos_simple/03_victorias.png', bbox_inches='tight')
    plt.close()

def grafico_03_significancia(df_resultados):
    """Gráfico de significancia estadística."""
    
    # Filtrar métricas con p-valor válido
    df_valid = df_resultados[df_resultados['p_valor'].notna()].copy()
    
    fig, ax = plt.subplots(figsize=(12, 6))
    
    metricas = df_valid['Métrica'].values
    p_valores = df_valid['p_valor'].values
    significativos = df_valid['Significativo'].values
    mejores = df_valid['Mejor'].values
    
    y_pos = np.arange(len(metricas))
    colores = ['#00B894' if s else '#E74C3C' for s in significativos]
    
    bars = ax.barh(y_pos, -np.log10(p_valores), color=colores, edgecolor='white')
    
    # Línea de significancia
    ax.axvline(-np.log10(0.05), color='red', linestyle='--', linewidth=2,
               label='alpha = 0.05 (umbral)')
    
    ax.set_yticks(y_pos)
    ax.set_yticklabels([f'{m}\n(Mejor: {mej})' for m, mej in zip(metricas, mejores)])
    ax.set_xlabel('-log10(p-valor)', fontsize=11)
    ax.set_title('SIGNIFICANCIA ESTADÍSTICA (Kruskal-Wallis)\nVerde = Diferencia significativa entre asistentes', 
                 fontsize=12, fontweight='bold')
    
    for bar, p in zip(bars, p_valores):
        ax.text(bar.get_width() + 0.05, bar.get_y() + bar.get_height()/2,
               f'p={p:.4f}', va='center', fontsize=9)
    
    ax.legend(loc='lower right')
    plt.tight_layout()
    plt.savefig('graficos_simple/04_significancia.png', bbox_inches='tight')
    plt.close()

def grafico_04_por_lenguaje(df, metricas):
    """Comparación por lenguaje de programación - Pruebas Unitarias."""
    
    fig, axes = plt.subplots(1, 2, figsize=(12, 5))
    
    asistentes = df['Asistente'].unique()
    lenguajes = ['Java', 'Javascript']
    
    for idx, lenguaje in enumerate(lenguajes):
        ax = axes[idx]
        df_lang = df[df['Lenguaje'] == lenguaje]
        
        # Solo mostrar Pruebas (%) - métrica más importante de eficacia
        promedios = [df_lang[df_lang['Asistente'] == a]['Pruebas (%)'].mean() 
                    for a in asistentes]
        
        bars = ax.bar(asistentes, promedios,
                     color=[COLORES[a] for a in asistentes],
                     edgecolor='white', linewidth=2)
        
        # Marcar el mejor
        mejor_idx = np.argmax(promedios)
        bars[mejor_idx].set_edgecolor('gold')
        bars[mejor_idx].set_linewidth(4)
        
        ax.set_ylabel('Pruebas Unitarias (%)')
        ax.set_title(f'{lenguaje}', fontsize=12, fontweight='bold')
        ax.set_ylim(0, 110)
        
        for bar, val in zip(bars, promedios):
            ax.text(bar.get_x() + bar.get_width()/2, bar.get_height() + 2,
                   f'{val:.1f}%', ha='center', fontweight='bold')
    
    plt.suptitle('PRUEBAS UNITARIAS POR LENGUAJE DE PROGRAMACIÓN', 
                 fontsize=13, fontweight='bold', y=1.02)
    plt.tight_layout()
    plt.savefig('graficos_simple/05_por_lenguaje.png', bbox_inches='tight')
    plt.close()

def grafico_05_por_dificultad(df):
    """Comparación por nivel de dificultad."""
    
    fig, axes = plt.subplots(1, 3, figsize=(14, 5))
    
    asistentes = df['Asistente'].unique()
    dificultades = ['Fácil', 'Medio', 'Difícil']
    
    for idx, dificultad in enumerate(dificultades):
        ax = axes[idx]
        df_dif = df[df['Dificultad'] == dificultad]
        
        # Mostrar Pruebas (%) para cada asistente
        promedios = [df_dif[df_dif['Asistente'] == a]['Pruebas (%)'].mean() 
                    for a in asistentes]
        
        bars = ax.bar(asistentes, promedios,
                     color=[COLORES[a] for a in asistentes],
                     edgecolor='white', linewidth=2)
        
        mejor_idx = np.argmax(promedios)
        bars[mejor_idx].set_edgecolor('gold')
        bars[mejor_idx].set_linewidth(4)
        
        ax.set_title(f'Dificultad: {dificultad}', fontsize=12, fontweight='bold')
        ax.set_ylabel('Pruebas Unitarias (%)')
        ax.set_ylim(0, 110)
        
        for bar, val in zip(bars, promedios):
            ax.text(bar.get_x() + bar.get_width()/2, bar.get_height() + 2,
                   f'{val:.1f}%', ha='center', fontweight='bold')
    
    plt.suptitle('PRUEBAS UNITARIAS POR NIVEL DE DIFICULTAD', 
                 fontsize=13, fontweight='bold', y=1.02)
    plt.tight_layout()
    plt.savefig('graficos_simple/06_por_dificultad.png', bbox_inches='tight')
    plt.close()

def grafico_06_tabla_resumen(df_resultados, victorias):
    """Tabla resumen final."""
    
    fig, ax = plt.subplots(figsize=(16, 10))
    ax.axis('off')
    
    # Preparar datos
    headers = ['Métrica', 'Copilot\n(Prom ± DE)', 'Tabnine\n(Prom ± DE)', 
               'Qodo.ai\n(Prom ± DE)', 'Mejor', 'p-valor', 'Sig.']
    
    data = []
    for _, row in df_resultados.iterrows():
        sig = '✓' if row['Significativo'] else '—'
        p_str = f"{row['p_valor']:.4f}" if not np.isnan(row['p_valor']) else 'N/A'
        
        data.append([
            row['Métrica'],
            f"{row['Copilot_promedio']:.2f} ± {row['Copilot_std']:.2f}",
            f"{row['Tabnine_promedio']:.2f} ± {row['Tabnine_std']:.2f}",
            f"{row['Qodo.ai_promedio']:.2f} ± {row['Qodo.ai_std']:.2f}",
            row['Mejor'],
            p_str,
            sig
        ])
    
    # Agregar fila de victorias
    data.append(['─'*15, '─'*15, '─'*15, '─'*15, '─'*10, '─'*10, '─'*5])
    data.append(['TOTAL VICTORIAS', 
                f"{victorias['Copilot']}/9",
                f"{victorias['Tabnine']}/9",
                f"{victorias['Qodo.ai']}/9",
                max(victorias, key=victorias.get), '', ''])
    
    tabla = ax.table(cellText=data, colLabels=headers, loc='center',
                     cellLoc='center', colColours=['#3498DB']*len(headers))
    
    tabla.auto_set_font_size(False)
    tabla.set_fontsize(9)
    tabla.scale(1.2, 1.8)
    
    # Encabezados en blanco
    for j in range(len(headers)):
        tabla[(0, j)].set_text_props(color='white', fontweight='bold')
    
    plt.title('TABLA RESUMEN DE RESULTADOS\n(Prom = Promedio, DE = Desviación Estándar, Sig. = Significativo p<0.05)', 
              fontsize=12, fontweight='bold', pad=20)
    
    plt.tight_layout()
    plt.savefig('graficos_simple/07_tabla_resumen.png', bbox_inches='tight')
    plt.close()

def exportar_excel(df, df_resultados, victorias):
    """Exporta resultados a Excel."""
    
    with pd.ExcelWriter('resultados_simple.xlsx', engine='openpyxl') as writer:
        # Datos originales
        df.to_excel(writer, sheet_name='Datos_Originales', index=False)
        
        # Resultados estadísticos
        df_resultados.to_excel(writer, sheet_name='Estadisticas', index=False)
        
        # Victorias
        df_victorias = pd.DataFrame([victorias])
        df_victorias.to_excel(writer, sheet_name='Victorias', index=False)

def main():
    """Función principal."""
    
    print("="*80)
    print("ANÁLISIS ESTADÍSTICO SIMPLIFICADO")
    print("Comparación de Asistentes de Programación IA")
    print("="*80)
    
    # Crear carpeta
    import os
    os.makedirs('graficos_simple', exist_ok=True)
    print("\n✅ Carpeta 'graficos_simple/' creada")
    
    # Cargar datos
    df = cargar_datos()
    print(f"✅ Datos cargados: {len(df)} observaciones")
    
    # Definir métricas
    metricas = definir_metricas()
    
    # Calcular estadísticas
    df_resultados = calcular_estadisticas(df, metricas)
    
    # Contar victorias
    victorias = contar_victorias(df_resultados)
    
    # Generar gráficos
    print("\n🎨 Generando gráficos...")
    grafico_01_comparacion_metricas(df, metricas)
    print("   ✓ 01_metricas_calidad.png")
    print("   ✓ 02_metricas_eficacia.png")
    
    grafico_03_significancia(df_resultados)
    print("   ✓ 03_significancia.png")
    
    grafico_04_por_lenguaje(df, metricas)
    print("   ✓ 04_por_lenguaje.png")
    
    grafico_05_por_dificultad(df)
    print("   ✓ 05_por_dificultad.png")
    
    # Exportar
    print("\n💾 Exportando resultados...")
    exportar_excel(df, df_resultados, victorias)
    print("   ✓ resultados_simple.xlsx")
    
    # Resumen final
    print("\n" + "="*80)
    print("🎉 ¡ANÁLISIS COMPLETADO!")
    print("="*80)
    
    print("\n📊 RESUMEN DE VICTORIAS (mejor en cada métrica):")
    for asist, wins in sorted(victorias.items(), key=lambda x: x[1], reverse=True):
        barra = "█" * wins + "░" * (9-wins)
        print(f"   {asist:12} [{barra}] {wins}/9")
    
    print("\n⚠️  MÉTRICAS CON DIFERENCIA SIGNIFICATIVA (p < 0.05):")
    sig = df_resultados[df_resultados['Significativo'] == True]
    if len(sig) > 0:
        for _, row in sig.iterrows():
            print(f"   • {row['Métrica']}: {row['Mejor']} es significativamente mejor (p={row['p_valor']:.4f})")
    else:
        print("   • Ninguna métrica mostró diferencias estadísticamente significativas")
    
    print("\n" + "="*80)

if __name__ == "__main__":
    main()
