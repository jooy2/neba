import { Card, Grid, GridContainer, HeatmapChart } from 'neba';

const WEEKS = ['W1', 'W2', 'W3', 'W4', 'W5', 'W6'];

const RETENTION = [
  { name: 'Jan', data: [100, 68, 54, 47, 43, 41] },
  { name: 'Feb', data: [100, 71, 58, 51, 48, 45] },
  { name: 'Mar', data: [100, 74, 62, 56, 52, 50] },
  { name: 'Apr', data: [100, 77, 66, 60, 57, null] }
];

export default function HeatmapChartLabels() {
  return (
    <GridContainer spacing={3} padded={false}>
      <Grid span={{ xs: 12, md: 6 }}>
        <Card title="valueLabels" size="sm" className="h-full">
          <HeatmapChart
            label="Retention by cohort and week"
            size="sm"
            categories={WEEKS}
            series={RETENTION}
            valueLabels="all"
            format={{ style: 'unit', unit: 'percent', maximumFractionDigits: 0 }}
            min={0}
            max={100}
          />
        </Card>
      </Grid>
      <Grid span={{ xs: 12, md: 6 }}>
        <Card title="min · max" size="sm" className="h-full">
          <HeatmapChart
            label="Retention by cohort and week, scaled to the data"
            size="sm"
            categories={WEEKS}
            series={RETENTION}
          />
        </Card>
      </Grid>
    </GridContainer>
  );
}
