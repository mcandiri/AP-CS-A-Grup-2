package Grup1;

public class Lesson37 {

	public static void main(String[] args) {

		Height h1 = new Height(6,19);
		Height h2 = new Height(12);
		Height h4 = new Height();
		
		Height[] heights = new Height[4];
		
		heights[0] = h1;
		heights[1] = h2; 
		heights[2] = h4 ;
		heights[3] = new Height(8,5);
		
		
		for(int i=0 ; i< heights.length ; i++) {
			System.out.println(heights[i]);
		}
		
		
		int maxFeet = heights[0].getFeet();
		for(int i=0 ; i< heights.length ; i++) {
			if(heights[i].getFeet() > maxFeet) {
				maxFeet =heights[i].getFeet();
			}
		}
		
		System.out.println(maxFeet);
		
		
		for( Height h : heights) {
			System.out.println(h);
		}
		
		Height h5 = new Height(0,0);
		
		for(int i=0 ; i< heights.length ; i++) {
			h5.addHeight(heights[i]);
		}
		
		System.out.println(h5);
	}

}
