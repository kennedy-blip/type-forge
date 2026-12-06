use crate::bezier_metrics::Point;
#[derive(Clone,Debug)]
pub struct ContourSample { pub points: Vec<Point> }
#[derive(Clone,Copy,Debug,PartialEq)]
pub struct KernResult { pub kern:f64, pub distance:f64, pub target_distance:f64 }
pub fn minimum_distance(left:&ContourSample,right:&ContourSample)->Option<(f64,Point,Point)>{let mut best:Option<(f64,Point,Point)>=None;for a in &left.points{for b in &right.points{let d=a.distance(*b);if best.map_or(true,|current|d<current.0){best=Some((d,*a,*b));}}}best}
pub fn auto_kern_pair(left:&ContourSample,right:&ContourSample,target_distance:f64,upm:f64)->KernResult{let distance=minimum_distance(left,right).map(|hit|hit.0).unwrap_or(target_distance);let proposed=target_distance-distance;let lower=-0.15*upm;let upper=0.02*upm;KernResult{kern:proposed.clamp(lower,upper),distance,target_distance}}
pub fn spacing_score(white_areas:&[f64])->(f64,f64,f64){if white_areas.is_empty(){return(0.0,0.0,0.0)}let mean=white_areas.iter().sum::<f64>()/white_areas.len() as f64;let variance=white_areas.iter().map(|x|(x-mean).powi(2)).sum::<f64>()/white_areas.len() as f64;let sd=variance.sqrt();let score=(100.0*(1.0-sd/mean.abs().max(1.0))).clamp(0.0,100.0);(score,mean,sd)}
