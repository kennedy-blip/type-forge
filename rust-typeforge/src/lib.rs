pub mod bezier_metrics;
pub mod kerning_optimizer;

#[cfg(test)]
mod golden_tests {
    use crate::bezier_metrics::{outline_area, Point};
    use crate::kerning_optimizer::{auto_kern_pair, ContourSample};

    #[test]
    fn square_area_is_ten_thousand() {
        let square = vec![Point::new(0.0, 0.0), Point::new(100.0, 0.0), Point::new(100.0, 100.0), Point::new(0.0, 100.0)];
        assert!((outline_area(&[square]) - 10_000.0).abs() < 1e-9);
    }

    #[test]
    fn contour_kern_is_clamped_and_deterministic() {
        let left = ContourSample { points: vec![Point::new(0.0, 0.0), Point::new(20.0, 60.0)] };
        let right = ContourSample { points: vec![Point::new(10.0, 0.0), Point::new(35.0, 60.0)] };
        let result = auto_kern_pair(&left, &right, 5.0, 1000.0);
        assert!(result.kern < 0.0);
        assert_eq!(result.kern, auto_kern_pair(&left, &right, 5.0, 1000.0).kern);
    }
}
