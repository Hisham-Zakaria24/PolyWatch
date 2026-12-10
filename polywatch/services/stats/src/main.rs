//! polystats: reads one number per line from stdin, prints one JSON object
//! with descriptive statistics. Zero dependencies, nearest-rank percentiles.
use std::io::{self, Read};

fn percentile(sorted: &[f64], p: f64) -> f64 {
    if sorted.is_empty() {
        return 0.0;
    }
    let rank = ((p / 100.0) * sorted.len() as f64).ceil() as usize;
    let idx = rank.max(1) - 1;
    sorted[idx.min(sorted.len() - 1)]
}

fn round3(x: f64) -> f64 {
    (x * 1000.0).round() / 1000.0
}

fn main() {
    let mut input = String::new();
    io::stdin().read_to_string(&mut input).expect("failed to read stdin");

    let mut values: Vec<f64> = input
        .lines()
        .filter_map(|l| l.trim().parse::<f64>().ok())
        .filter(|v| v.is_finite())
        .collect();

    values.sort_by(|a, b| a.partial_cmp(b).unwrap());
    let n = values.len();

    if n == 0 {
        println!("{{\"count\":0,\"min\":0,\"max\":0,\"mean\":0,\"stddev\":0,\"p50\":0,\"p90\":0,\"p95\":0,\"p99\":0}}");
        return;
    }

    let sum: f64 = values.iter().sum();
    let mean = sum / n as f64;
    let var = values.iter().map(|v| (v - mean).powi(2)).sum::<f64>() / n as f64;

    println!(
        "{{\"count\":{},\"min\":{},\"max\":{},\"mean\":{},\"stddev\":{},\"p50\":{},\"p90\":{},\"p95\":{},\"p99\":{}}}",
        n,
        round3(values[0]),
        round3(values[n - 1]),
        round3(mean),
        round3(var.sqrt()),
        round3(percentile(&values, 50.0)),
        round3(percentile(&values, 90.0)),
        round3(percentile(&values, 95.0)),
        round3(percentile(&values, 99.0)),
    );
}
