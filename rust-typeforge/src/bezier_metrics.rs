#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Point { pub x: f64, pub y: f64 }
impl Point {
    pub const fn new(x: f64, y: f64) -> Self { Self { x, y } }
    pub fn distance(self, other: Self) -> f64 { (self.x - other.x).hypot(self.y - other.y) }
    fn lerp(self, other: Self, t: f64) -> Self { Self::new(self.x + (other.x-self.x)*t, self.y + (other.y-self.y)*t) }
}
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Cubic { pub p0: Point, pub p1: Point, pub p2: Point, pub p3: Point }
impl Cubic {
    pub fn at(self, t: f64) -> Point {
        let u=1.0-t;
        Point::new(u.powi(3)*self.p0.x+3.0*u.powi(2)*t*self.p1.x+3.0*u*t.powi(2)*self.p2.x+t.powi(3)*self.p3.x,
        u.powi(3)*self.p0.y+3.0*u.powi(2)*t*self.p1.y+3.0*u*t.powi(2)*self.p2.y+t.powi(3)*self.p3.y)
    }
    pub fn derivative(self, t: f64) -> Point {
        let u=1.0-t;
        Point::new(3.0*u*u*(self.p1.x-self.p0.x)+6.0*u*t*(self.p2.x-self.p1.x)+3.0*t*t*(self.p3.x-self.p2.x),
        3.0*u*u*(self.p1.y-self.p0.y)+6.0*u*t*(self.p2.y-self.p1.y)+3.0*t*t*(self.p3.y-self.p2.y))
    }
    pub fn split(self, t:f64) -> (Self,Self) {
        let a=self.p0.lerp(self.p1,t);let b=self.p1.lerp(self.p2,t);let c=self.p2.lerp(self.p3,t);
        let d=a.lerp(b,t);let e=b.lerp(c,t);let f=d.lerp(e,t);
        (Self{p0:self.p0,p1:a,p2:d,p3:f},Self{p0:f,p1:e,p2:c,p3:self.p3})
    }
}
const GL12: [(f64,f64);12] = [
    (-0.9815606342467192,0.04717533638651183),(-0.9041172563704749,0.1069393259953184),
    (-0.7699026741943047,0.1600783285433462),(-0.5873179542866175,0.2031674267230659),
    (-0.3678314989981802,0.2334925365383548),(-0.1252334085114692,0.2491470458134028),
    (0.1252334085114692,0.2491470458134028),(0.3678314989981802,0.2334925365383548),
    (0.5873179542866175,0.2031674267230659),(0.7699026741943047,0.1600783285433462),
    (0.9041172563704749,0.1069393259953184),(0.9815606342467192,0.04717533638651183),
];
pub fn curve_length(curve:Cubic)->f64 { GL12.iter().map(|(x,w)|curve.derivative((x+1.0)*0.5).distance(Point::new(0.0,0.0))*w*0.5).sum() }
pub fn signed_area(contour:&[Point])->f64 { if contour.len()<3{return 0.0};let mut sum=0.0;for i in 0..contour.len(){let a=contour[i];let b=contour[(i+1)%contour.len()];sum+=a.x*b.y-b.x*a.y;}sum*0.5 }
pub fn outline_area(contours:&[Vec<Point>])->f64 { contours.iter().map(|c|signed_area(c)).sum() }
pub fn winding_number(point:Point,contour:&[Point])->i32 { let mut winding=0;for i in 0..contour.len(){let a=contour[i];let b=contour[(i+1)%contour.len()];let cross=(b.x-a.x)*(point.y-a.y)-(point.x-a.x)*(b.y-a.y);if a.y<=point.y&&b.y>point.y&&cross>0.0{winding+=1}else if a.y>point.y&&b.y<=point.y&&cross<0.0{winding-=1}}winding }
pub fn point_in_outline(point:Point,contours:&[Vec<Point>])->bool { contours.iter().map(|c|winding_number(point,c)).sum::<i32>()!=0 }
pub fn flatten_cubic(curve:Cubic,tolerance:f64,max_depth:u8)->Vec<Point>{fn flat(c:Cubic,tol:f64,depth:u8,max:u8,out:&mut Vec<Point>){let dx=c.p3.x-c.p0.x;let dy=c.p3.y-c.p0.y;let den=dx.hypot(dy).max(1e-12);let dist=|p:Point|((dy*p.x-dx*p.y+c.p3.x*c.p0.y-c.p3.y*c.p0.x)/den).abs();if depth>=max||dist(c.p1).max(dist(c.p2))<=tol{out.push(c.p3);return}let(l,r)=c.split(0.5);flat(l,tol,depth+1,max,out);flat(r,tol,depth+1,max,out)}let mut out=vec![curve.p0];flat(curve,tolerance,0,max_depth,&mut out);out}
