import React from 'react'
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Font,
} from '@react-pdf/renderer'
import { WeeklyReport } from '@/types/reports'

const styles = StyleSheet.create({
  page: {
    fontFamily: 'Helvetica',
    fontSize: 11,
    padding: 40,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
    paddingBottom: 16,
    borderBottomWidth: 2,
    borderBottomColor: '#2563EB',
  },
  headerLeft: {
    flexDirection: 'column',
  },
  logo: {
    fontSize: 24,
    fontFamily: 'Helvetica-Bold',
    color: '#2563EB',
  },
  logoSub: {
    fontSize: 9,
    color: '#64748B',
    marginTop: 2,
  },
  headerRight: {
    flexDirection: 'column',
    alignItems: 'flex-end',
  },
  headerDate: {
    fontSize: 9,
    color: '#64748B',
  },
  title: {
    fontSize: 16,
    fontFamily: 'Helvetica-Bold',
    color: '#1E293B',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 10,
    color: '#64748B',
    marginBottom: 20,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 12,
    fontFamily: 'Helvetica-Bold',
    color: '#1E293B',
    marginBottom: 8,
    paddingBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  kpiCard: {
    width: '30%',
    backgroundColor: '#F8FAFC',
    borderRadius: 6,
    padding: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  kpiLabel: {
    fontSize: 8,
    color: '#64748B',
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  kpiValue: {
    fontSize: 18,
    fontFamily: 'Helvetica-Bold',
    color: '#1E293B',
  },
  kpiChange: {
    fontSize: 9,
    marginTop: 2,
  },
  changePositive: {
    color: '#16A34A',
  },
  changeNegative: {
    color: '#DC2626',
  },
  table: {
    width: '100%',
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    padding: '6 8',
    borderRadius: 4,
    marginBottom: 2,
  },
  tableRow: {
    flexDirection: 'row',
    padding: '5 8',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  tableCell: {
    flex: 1,
    fontSize: 9,
    color: '#475569',
  },
  tableCellHeader: {
    flex: 1,
    fontSize: 9,
    fontFamily: 'Helvetica-Bold',
    color: '#374151',
  },
  footer: {
    position: 'absolute',
    bottom: 30,
    left: 40,
    right: 40,
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingTop: 8,
  },
  footerText: {
    fontSize: 8,
    color: '#94A3B8',
  },
})

function formatCurrency(value: number): string {
  return `$${value.toLocaleString('es-AR')}`
}

function formatChange(pct: number): string {
  const sign = pct >= 0 ? '+' : ''
  return `${sign}${pct}% vs semana anterior`
}

interface Props {
  report: WeeklyReport
  clubNombre?: string
}

export function WeeklyReportPDF({ report, clubNombre = 'Club' }: Props) {
  const { datos } = report
  const { resumen, por_cancha, top_jugadores, proyeccion } = datos

  const periodoLabel = `${report.semana_inicio} al ${report.semana_fin}`

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.logo}>Padelero</Text>
            <Text style={styles.logoSub}>padelero.app</Text>
          </View>
          <View style={styles.headerRight}>
            <Text style={styles.headerDate}>Generado: {datos.generado_at?.split('T')[0] ?? ''}</Text>
          </View>
        </View>

        <Text style={styles.title}>Reporte Semanal — {clubNombre}</Text>
        <Text style={styles.subtitle}>Período: {periodoLabel}</Text>

        {/* Resumen ejecutivo */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Resumen Ejecutivo</Text>
          <View style={styles.kpiGrid}>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>Reservas</Text>
              <Text style={styles.kpiValue}>{resumen.reservas_total}</Text>
              <Text style={[
                styles.kpiChange,
                resumen.reservas_cambio_pct >= 0 ? styles.changePositive : styles.changeNegative
              ]}>
                {formatChange(resumen.reservas_cambio_pct)}
              </Text>
            </View>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>Ingresos ARS</Text>
              <Text style={styles.kpiValue}>{formatCurrency(resumen.ingresos_total)}</Text>
              <Text style={[
                styles.kpiChange,
                resumen.ingresos_cambio_pct >= 0 ? styles.changePositive : styles.changeNegative
              ]}>
                {formatChange(resumen.ingresos_cambio_pct)}
              </Text>
            </View>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>Jugadores Únicos</Text>
              <Text style={styles.kpiValue}>{resumen.jugadores_unicos}</Text>
            </View>
          </View>
        </View>

        {/* Por cancha */}
        {por_cancha && por_cancha.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Ocupación por Cancha</Text>
            <View style={styles.table}>
              <View style={styles.tableHeader}>
                <Text style={styles.tableCellHeader}>Cancha</Text>
                <Text style={styles.tableCellHeader}>Reservas</Text>
                <Text style={styles.tableCellHeader}>Ingresos ARS</Text>
              </View>
              {por_cancha.map((c, i) => (
                <View key={i} style={styles.tableRow}>
                  <Text style={styles.tableCell}>{c.nombre}</Text>
                  <Text style={styles.tableCell}>{c.horas_reservadas}</Text>
                  <Text style={styles.tableCell}>{formatCurrency(c.ingresos)}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Proyección */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Proyección Próxima Semana</Text>
          <View style={styles.kpiGrid}>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>Reservas Confirmadas</Text>
              <Text style={styles.kpiValue}>{proyeccion.reservas_proxima_semana}</Text>
            </View>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>Ingresos Proyectados</Text>
              <Text style={styles.kpiValue}>{formatCurrency(proyeccion.ingresos_proyectados)}</Text>
            </View>
          </View>
        </View>

        {/* Footer */}
        <View style={styles.footer} fixed>
          <Text style={styles.footerText}>Padelero.app — Reporte Semanal</Text>
          <Text style={styles.footerText}>{periodoLabel}</Text>
        </View>
      </Page>
    </Document>
  )
}
