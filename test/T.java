import ru.platiminder.Schedule;
import java.util.*;
public class T {
  static void eq(Object a,Object b){ if(!a.equals(b)) throw new AssertionError(a+" != "+b); }
  static long d(String s){return Schedule.epochDay(s);}
  public static void main(String[] x){
    eq(Schedule.advance(d("2027-01-31"),"month",1,d("2027-01-31")), d("2027-02-28"));
    eq(Schedule.advance(d("2027-01-31"),"month",1,d("2027-02-28")), d("2027-03-31"));
    eq(Schedule.advance(d("2028-02-29"),"year",1,d("2028-02-29")), d("2029-02-28"));
    eq(Schedule.advance(d("2026-12-29"),"week",2,d("2026-12-29")), d("2027-01-12"));
    TimeZone tz=TimeZone.getTimeZone("Europe/Moscow"); long n=d("2027-01-10");
    long from=Schedule.fireTime(d("2027-01-01"),0,0,tz), to=Schedule.fireTime(d("2027-03-31"),23,59,tz);
    int[] off={3,1,0};
    eq(Schedule.events(n,n,"month",1,false,off,false,10,0,tz,from,to).size(),3);
    eq(Schedule.events(n,n,"month",1,false,off,true,10,0,tz,from,to).size(),33);
    eq(Schedule.events(n,n,"month",1,true,off,true,10,0,tz,from,to).size(),9);
    eq(Schedule.events(n,n,"once",1,false,off,false,10,0,tz,from,to).size(),3);
    System.out.println("Java: все тесты пройдены");
  }
}
